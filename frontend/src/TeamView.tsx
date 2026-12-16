import { ProviderLogo } from "./ProviderLogo";

import {
  CheckCircle2,
  Circle,
  Clock3,
  CircleAlert,
  Ban,
  Send,
  Users,
} from "lucide-react";
import { locale } from "./i18n";
import "./team-view.css";

const en = locale === "en-US";
const states = {
  idle: [Circle, en ? "Ready" : "Prêt"],
  queued: [Clock3, en ? "Queued" : "En attente"],
  running: [Send, en ? "Request sent" : "Requête lancée"],
  done: [CheckCircle2, en ? "Done" : "Terminé"],
  failed: [CircleAlert, en ? "Blocked" : "Bloqué"],
  limited: [CircleAlert, en ? "Quota reached" : "Limite atteinte"],
  stopped: [Ban, en ? "Stopped" : "Arrêté"],
} as const;
export type Phase = keyof typeof states;
export type Member = {
  name: string;
  role: string;
  provider: string;
  providerId?: string;
  accountId: string;
  account: string;
  model: string;
  phase: Phase;
};
export type Link = { from: number; to: number; seq: number; live?: boolean };
export function point(i: number, n: number) {
  const a = (2 * Math.PI * i) / n - Math.PI / 2;
  return { x: 50 + 36 * Math.cos(a), y: 50 + 38 * Math.sin(a) };
}
export function TeamView({
  members,
  links,
  selected,
  onSelect,
  list,
  objective,
}: {
  members: Member[];
  links: Link[];
  selected: number;
  onSelect: (i: number) => void;
  list: boolean;
  objective: string;
}) {
  const n = members.length;
  const wheel = !list && n <= 8;
  const done = members.filter((m) => m.phase === "done").length;
  const counts = members.map(
    (m) =>
      members.filter(
        (a) =>
          m.accountId &&
          a.accountId === m.accountId &&
          a.provider === m.provider,
      ).length,
  );
  return (
    <section className="teamView" data-size={n}>
      <div
        data-many={n > 4}
        className={wheel ? "teamWheel" : "teamGrid"}
        data-list={list}
      >
        <div className="teamGoal">
          <strong>
            {done} / {n}
          </strong>
          <span title={objective}>
            {objective || (en ? "Objective" : "Objectif")}
          </span>
        </div>
        {wheel && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <ellipse
              cx="50"
              cy="50"
              rx="36"
              ry="38"
              fill="none"
              stroke="currentColor"
              strokeDasharray=".6 1.4"
              strokeWidth=".2"
            />
            {links.map(({ from, to, seq, live = true }) => {
              if (from >= n || to >= n || from < 0 || to < 0) return null;
              const a = point(from, n),
                b = point(to, n);
              return (
                <g key={seq}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="currentColor"
                    strokeWidth=".32"
                  />
                  {live && (
                    <g transform={`translate(${a.x} ${a.y})`}>
                      <circle
                        className="teamPulse"
                        r=".75"
                        fill="currentColor"
                        style={
                          {
                            "--dx": b.x - a.x + "px",
                            "--dy": b.y - a.y + "px",
                          } as React.CSSProperties
                        }
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        <div className="teamNodes" role="group" aria-label="Agents">
          {members.map((m, i) => {
            const [Mark, label] = states[m.phase];
            const p = point(i, n);
            const shared = counts[i] > 1;
            const caption = [
              m.name,
              m.role,
              label,
              m.provider,
              m.account,
              m.model,
              shared ? (en ? "Shared quota" : "Quota partagé") : "",
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <button
                type="button"
                className="teamNode"
                key={i}
                style={{ left: p.x + "%", top: p.y + "%" }}
                data-phase={m.phase}
                data-shared={shared}
                aria-label={caption}
                title={caption}
                aria-pressed={i === selected}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => {
                  const next = (
                    {
                      ArrowRight: i + 1,
                      ArrowDown: i + 1,
                      ArrowLeft: i - 1,
                      ArrowUp: i - 1,
                      Home: 0,
                      End: n - 1,
                    } as Record<string, number>
                  )[e.key];
                  if (typeof next !== "number") return;
                  e.preventDefault();
                  (
                    e.currentTarget.parentElement?.children[
                      (next + n) % n
                    ] as HTMLElement
                  )?.focus();
                }}
              >
                <span className="teamFace" aria-hidden>
                  {i === 0
                    ? "★"
                    : m.name.trim().slice(0, 2).toUpperCase() || i + 1}
                </span>
                <strong>{m.name}</strong>
                <small>{m.role}</small>
                <span className="teamPhase">
                  <Mark size={14} />
                  {label}
                </span>
                <small>
                  {m.providerId && <ProviderLogo id={m.providerId} size={13} />}{" "}
                  {shared && <Users size={12} />} {m.provider} · {m.account}
                </small>
                <small>{m.model}</small>
              </button>
            );
          })}
        </div>
      </div>
      <small>
        {en
          ? "Star · lead. Lines · delivered messages."
          : "Étoile · responsable. Traits · messages transmis."}{" "}
        {counts.some((v) => v > 1) &&
          (en
            ? "Double border · shared quota, one request at a time."
            : "Bord double · quota partagé, une requête à la fois.")}
      </small>
    </section>
  );
}
