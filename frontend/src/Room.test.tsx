import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { Room, RoomStop } from "./Room";
import { useAccounts } from "./features/accounts/store";
import "./i18n";
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  isTauri: () => true,
  Channel: class {
    onmessage = () => {};
  },
}));
afterEach(cleanup);
it("pilote une revue à trois sur un même compte et n'affiche que les événements reçus", async () => {
  useAccounts.setState({
    accounts: [
      {
        id: "a",
        providerId: "sample.test",
        displayName: "Profil",
        authMethod: "account",
        enabled: true,
        lifecycle: "active",
        createdAt: "",
        updatedAt: "",
        position: 0,
        lastCheckedAt: null,
        lastUsedAt: null,
      },
    ],
    providers: [
      {
        id: "sample.test",
        name: "Exemple",
        available: true,
        availability: "available",
        description: "",
        icon: "",
        integrationVersion: "1",
        installationUrl: null,
        capabilities: {
          streaming: true,
          teamPlan: true,
          status: true,
          accountLogin: true,
          apiKey: false,
          toolDetection: false,
          quota: false,
          logout: true,
          isolatedConfig: true,
        },
      },
    ],
    checking: {},
    statuses: { a: "connected" },
  });
  let send!: (value: unknown) => void;
  let cancel!: () => void;
  vi.mocked(invoke).mockImplementation(async (cmd, args) => {
    if (cmd === "start_room") {
      const call = args as {
        mission: { agents: { account: string }[] };
        events: { onmessage: typeof send };
      };
      expect(call.mission.agents.map((a) => a.account)).toEqual([
        "a",
        "a",
        "a",
      ]);
      send = call.events.onmessage;
      await new Promise((_, reject) => {
        cancel = () => reject("stopped");
      });
    } else if (cmd === "stop_room") cancel();
  });
  const v = render(
    <>
      <RoomStop />
      <Room />
    </>,
  );
  fireEvent.click(screen.getByText("Petite équipe"));
  fireEvent.change(screen.getByLabelText("Objectif commun"), {
    target: { value: "Comparer les options" },
  });
  fireEvent.click(screen.getByText("Lancer"));
  expect(screen.getByText("Vérification des profils…")).toBeTruthy();
  expect(v.container.querySelector(".teamPulse")).toBeNull();
  act(() => {
    send({
      index: 0,
      phase: "done",
      model: "m1",
      text: "Voici le plan",
      usage: 23,
    });
    send({ index: 1, phase: "running", from: [0], prompt: "Analyser" });
  });
  expect(v.container.querySelectorAll(".teamPulse")).toHaveLength(1);
  expect(screen.getByText("Voici le plan")).toBeTruthy();
  expect(screen.getByText("m1 · 23 jetons")).toBeTruthy();
  fireEvent.click(screen.getByText("Arrêter la Room"));
  expect(await screen.findByText("Exécution arrêtée.")).toBeTruthy();
  expect(v.container.querySelector(".teamPulse")).toBeNull();
});
