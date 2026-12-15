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
    let mut pending: Vec<usize> = (0..mission.agents.len()).collect();
    let mut busy = HashSet::new();
    let timeout = tokio::time::sleep(std::time::Duration::from_secs(mission.seconds));
    tokio::pin!(timeout);
    let result=async{
        for &i in &pending {emit(json!({"index":i,"phase":"queued"}))?;}
        while done.len()<mission.agents.len(){
            if *cancel.borrow() {return Err(STOP);}
            while tasks.len()<mission.parallel {
                let Some(pos)=pending.iter().position(|&i| !busy.contains(&mission.agents[i].account)
                    && mission.inputs(i).iter().all(|j|done.contains_key(j))) else {break;};
                let i=pending.remove(pos);
                busy.insert(mission.agents[i].account.clone());
                let prompt=mission.prompt(i,&done);
                if prompt.len()>65536{return Err("volume");}
                emit(json!({"index":i,"phase":"running","prompt":prompt,"from":mission.inputs(i)}))?;
                let future=run(i,prompt);
                tasks.spawn(async move{(i,future.await)});
            }
            let (i,out)=tokio::select!{
                biased;
                _=cancel.changed()=>return Err(STOP),
                _=&mut timeout=>return Err("timeout"),
                v=tasks.join_next()=>v.ok_or(BLOCK)?.map_err(|_|BLOCK)?
            };
            busy.remove(&mission.agents[i].account);
            let d=match out{
                Ok(d) if valid(&d.text,8192) && d.model.as_deref().is_none_or(|m|valid(m,180))=>d,
                other=>{
                    let reason=other.err().unwrap_or("filtered");
                    emit(json!({"index":i,"phase":if reason==LIMIT{LIMIT}else{"failed"},"reason":reason}))?;
                    return Err(reason);
                }
            };
            emit(json!({"index":i,"phase":"done","text":d.text,"model":d.model,"usage":d.usage}))?;
            done.insert(i,d.text);
        }
        Ok(())
    }.await;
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
