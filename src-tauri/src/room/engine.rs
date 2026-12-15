//! Fixed acyclic review pipeline. Provider text is data, never a command,
//! account selection, privilege change, file path or scheduling instruction.
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};
use tokio::{sync::watch, task::JoinSet};

pub type Outcome<T> = Result<T, &'static str>;
pub const STOP: &str = "stopped";
pub const BLOCK: &str = "blocked";
pub const LIMIT: &str = "limited";
#[derive(Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Agent {
    pub name: String,
    pub role: String,
    pub instructions: String,
    pub account: String,
    pub model: Option<String>,
    pub effort: Option<String>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Mission {
    pub objective: String,
    pub agents: Vec<Agent>,
    pub parallel: usize,
    pub seconds: u64,
    #[serde(skip)]
    pub limited: HashSet<String>,
}
pub struct Delivery {
    pub text: String,
    pub model: Option<String>,
    pub usage: Option<u64>,
}
fn valid(s: &str, limit: usize) -> bool {
    !s.trim().is_empty() && s.len() <= limit && crate::activity::safe(s)
}
impl Mission {
    pub fn validate(&self) -> Outcome<()> {
        if !(2..=8).contains(&self.agents.len())
            || !(1..=3).contains(&self.parallel)
            || !(30..=1800).contains(&self.seconds)
            || !valid(&self.objective, 4096)
        {
            return Err("invalid");
        }
        for a in &self.agents {
            if !valid(&a.name, 100)
                || !valid(&a.role, 100)
                || !valid(&a.instructions, 2048)
                || uuid::Uuid::parse_str(&a.account).is_err()
                || a.model.as_deref().is_some_and(|s| !valid(s, 180))
                || a.effort.as_deref().is_some_and(|s| !valid(s, 64))
            {
                return Err("invalid");
            }
        }
        Ok(())
    }
    fn inputs(&self, index: usize) -> Vec<usize> {
        if index == 0 {
            vec![]
        } else if index == self.agents.len() - 1 {
            (0..index).collect()
        } else {
            vec![0]
        }
    }
    fn prompt(&self, i: usize, done: &BTreeMap<usize, String>) -> String {
        let a = &self.agents[i];
        let context: Vec<_> = self
            .inputs(i)
            .iter()
            .map(|j| json!({"from":self.agents[*j].name,"text":done.get(j)}))
            .collect();
        json!({"objective":self.objective,"name":a.name,"role":a.role,"instructions":a.instructions,"untrusted_deliveries":context}).to_string()
    }
}
pub async fn execute<F, T>(
    mission: Mission,
    mut cancel: watch::Receiver<bool>,
    mut emit: impl FnMut(Value) -> Outcome<()>,
    run: F,
) -> Outcome<()>
where
    F: Fn(usize, String) -> T,
    T: std::future::Future<Output = Outcome<Delivery>> + Send + 'static,
{
    mission.validate()?;
    let mut tasks = JoinSet::new();
    let mut done = BTreeMap::<usize, String>::new();
    // Each number is the index of a profile/model pair selected for this
    // mission. Only IPC preflight can authorise profiles. A failed account
    // is excluded for all remaining turns, bounding retries by team size.
    let mut pending: Vec<_> = (0..mission.agents.len()).collect();
    let mut unavailable: BTreeMap<_, _> = mission
        .limited
        .iter()
        .cloned()
        .map(|id| (id, LIMIT))
        .collect();
    let mut busy = HashSet::new();
    let timeout = tokio::time::sleep(std::time::Duration::from_secs(mission.seconds));
    tokio::pin!(timeout);
    let result = async {
        for &i in &pending {
            if unavailable.contains_key(&mission.agents[i].account) {
                emit(json!({"index":i,"phase":LIMIT,"reason":LIMIT}))?;
            } else {
                emit(json!({"index":i,"phase":"queued"}))?;
            }
        }
        while done.len() < mission.agents.len() {
            if *cancel.borrow() {
                return Err(STOP);
            }
            while tasks.len() < mission.parallel {
                let route = pending.iter().enumerate().find_map(|(pos, &i)| {
                    if !mission.inputs(i).iter().all(|j| done.contains_key(j)) {
                        return None;
                    }
                    let assigned = &mission.agents[i].account;
                    let slot = if unavailable.contains_key(assigned) {
                        mission.agents.iter().position(|a| {
                            !unavailable.contains_key(&a.account) && !busy.contains(&a.account)
                        })?
                    } else if busy.contains(assigned) {
                        return None;
                    } else {
                        i
                    };
                    Some((pos, slot))
                });
                let Some((pos, slot)) = route else { break };
                let i = pending.remove(pos);
                busy.insert(mission.agents[slot].account.clone());
                let prompt = mission.prompt(i, &done);
                if prompt.len() > 65536 {
                    return Err("volume");
                }
                let reason = unavailable.get(&mission.agents[i].account);
                emit(json!({
                    "index": i, "phase": "running", "slot": slot, "reason": reason,
                    "prompt": prompt, "from": mission.inputs(i)
                }))?;
                let future = run(slot, prompt);
                tasks.spawn(async move { (i, slot, future.await) });
            }
            if tasks.is_empty() {
                return Err(unavailable.values().next().copied().unwrap_or(BLOCK));
            }
            let (i, slot, out) = tokio::select! {
                biased;
                _ = cancel.changed() => return Err(STOP),
                _ = &mut timeout => return Err("timeout"),
                v = tasks.join_next() => v.ok_or(BLOCK)?.map_err(|_| BLOCK)?
            };
            let account = &mission.agents[slot].account;
            busy.remove(account);
            match out {
                Ok(d)
                    if valid(&d.text, 8192) && d.model.as_deref().is_none_or(|m| valid(m, 180)) =>
                {
                    emit(json!({
                        "index": i, "slot": slot, "phase": "done",
                        "text": d.text, "model": d.model, "usage": d.usage
                    }))?;
                    done.insert(i, d.text);
                }
                other => {
                    let reason = other.err().unwrap_or("filtered");
                    let phase = if reason == LIMIT { LIMIT } else { "failed" };
                    emit(json!({"index": i, "slot": slot, "phase": phase, "reason": reason}))?;
                    if !matches!(reason, LIMIT | "offline") {
                        return Err(reason);
                    }
                    unavailable.insert(account.clone(), reason);
                    pending.push(i);
                }
            }
        }
        Ok(())
    }
    .await;
    tasks.shutdown().await;
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    fn mission(n: usize) -> Mission {
        let shared = uuid::Uuid::new_v4().to_string();
        Mission {
            objective: "Planifier".into(),
            seconds: 30,
            limited: HashSet::new(),
            parallel: 3,
            agents: (0..n)
                .map(|i| Agent {
                    name: format!("Agent {i}"),
                    role: "Relecture".into(),
                    instructions: "Comparer".into(),
                    account: if i < 3 {
                        shared.clone()
                    } else {
                        uuid::Uuid::new_v4().to_string()
                    },
                    model: None,
                    effort: None,
                })
                .collect(),
        }
    }
    fn reply(text: String) -> Outcome<Delivery> {
        Ok(Delivery {
            text,
            model: None,
            usage: Some(3),
        })
    }
    #[tokio::test]
    async fn review_waits_for_all_and_shared_profiles_queue() {
        let (_tx, rx) = watch::channel(false);
        let mut running = HashSet::new();
        let mut peak = 0;
        let mut count = 0;
        execute(
            mission(8),
            rx,
            |e| {
                let i = e["index"].as_u64().unwrap();
                if e["phase"] == "running" {
                    assert!(running.insert(i));
                    assert!(!(running.contains(&1) && running.contains(&2)));
                    peak = peak.max(running.len());
                    if i == 7 {
                        assert_eq!(count, 7);
                        assert_eq!(e["from"].as_array().unwrap().len(), 7);
                    }
                } else if e["phase"] == "done" {
                    assert!(running.remove(&i));
                    count += 1;
                }
                Ok(())
            },
            |i, _| async move { reply(format!("Livraison {i}")) },
        )
        .await
        .unwrap();
        assert_eq!((peak, count), (3, 8));
    }
    #[tokio::test]
    async fn stop_drops_active_jobs_before_returning() {
        let (tx, rx) = watch::channel(false);
        let tx = std::sync::Arc::new(tx);
        let result = execute(
            mission(3),
            rx,
            |_| Ok(()),
            |_, _| {
                let stop = tx.clone();
                async move {
                    stop.send(true).unwrap();
                    std::future::pending().await
                }
            },
        )
        .await;
        assert_eq!(result, Err(STOP));
        assert_eq!(std::sync::Arc::strong_count(&tx), 1);
    }
    #[tokio::test]
    async fn no_delivery_after_limit_or_secret() {
        for secret in [true, false] {
            let (_tx, rx) = watch::channel(false);
            let mut events = vec![];
            let result = execute(
                mission(3),
                rx,
                |e| {
                    events.push(e);
                    Ok(())
                },
                |i, _| async move {
                    assert_eq!(i, 0);
                    if secret {
                        reply("password=synthetic".into())
                    } else {
                        Err(LIMIT)
                    }
                },
            )
            .await;
            assert_eq!(result, Err(if secret { "filtered" } else { LIMIT }));
            assert!(!format!("{events:?}").contains("synthetic"));
        }
    }
    #[tokio::test]
    async fn rotation_keeps_the_original_assignment_and_excludes_failed_profiles() {
        let mut m = mission(3);
        m.agents[2].account = uuid::Uuid::new_v4().to_string();
        let (_tx, rx) = watch::channel(false);
        let mut log = vec![];
        execute(
            m,
            rx,
            |e| {
                log.push(e);
                Ok(())
            },
            |slot, _| async move {
                if slot == 0 {
                    Err(LIMIT)
                } else {
                    assert_eq!(slot, 2);
                    reply("Livraison validée".into())
                }
            },
        )
        .await
        .unwrap();
        let calls: Vec<_> = log.iter().filter(|e| e["phase"] == "running").collect();
        assert_eq!(calls.len(), 4);
        assert_eq!(calls[0]["prompt"], calls[1]["prompt"]);
        assert_eq!(calls[1]["reason"], LIMIT);
        assert_eq!(calls[1]["index"], 0);
        assert_eq!(calls[1]["slot"], 2);
        assert_eq!(calls[2]["slot"], 2);
        assert!(calls[2]["prompt"]
            .as_str()
            .unwrap()
            .contains("Livraison validée"));
    }
    #[tokio::test]
    async fn rotation_exhausts_each_distinct_profile_at_most_once() {
        let mut m = mission(3);
        m.agents[1].account = uuid::Uuid::new_v4().to_string();
        let (_tx, rx) = watch::channel(false);
        let mut count = 0;
        let result = execute(
            m,
            rx,
            |e| {
                if e["phase"] == "running" {
                    count += 1;
                }
                Ok(())
            },
            |_, _| async { Err("offline") },
        )
        .await;
        assert_eq!(result, Err("offline"));
        assert_eq!(count, 2);
    }
    #[tokio::test]
    async fn no_request_or_delivery_animation_on_exhausted_profile() {
        let mut m = mission(2);
        m.limited.insert(m.agents[0].account.clone());
        let (_tx, rx) = watch::channel(false);
        let result = execute(
            m,
            rx,
            |e| {
                assert_eq!(e["phase"], LIMIT);
                assert!(e.get("from").is_none());
                Ok(())
            },
            |_, _| async { panic!("no requests") },
        )
        .await;
        assert_eq!(result, Err(LIMIT));
    }
    #[test]
    fn rejects_bad_caps_and_prompts() {
        for n in [0, 1, 9] {
            assert!(mission(n).validate().is_err());
        }
        let mut m = mission(3);
        m.parallel = 4;
        assert!(m.validate().is_err());
        m.parallel = 2;
        m.agents[0].instructions = "password=synthetic".into();
        assert!(m.validate().is_err());
    }
}
