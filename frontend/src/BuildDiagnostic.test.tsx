import { afterEach, it, expect, vi } from "vitest";
import {
  cleanup,
  render,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { BuildDiagnostic, type Diagnostic } from "./BuildDiagnostic";
import "./i18n";
const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke, isTauri: () => false }));
afterEach(() => {
  cleanup();
  invoke.mockReset();
});
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const local: Diagnostic = {
  accountId: "a",
  version: "0.177.4",
  cwd: "Projet",
  home: "profil-local",
  policy: "untrusted",
  sandbox: "non interrogé",
  readiness: "non interrogé",
  cause: null,
  profile: {
    trust: "inconnu",
    source: "aucune entrée locale",
    config: "absent",
    sandbox: "absent",
  },
};
function View() {
  const [last, set] = useState<Diagnostic>();
  const [temporary, choose] = useState(false);
  return (
    <BuildDiagnostic
      accountId="a"
      account="Compte 1"
      id="chat"
      automatic={false}
      last={last}
      mxc={temporary}
      onMxc={choose}
      onResult={set}
      onClose={() => {}}
    />
  );
}
it("RPC simulé · inspecte sans écrire et exige un test temporaire avant la demande de confirmation", async () => {
  invoke.mockImplementation((_cmd, { action, mxc }) =>
    Promise.resolve(
      action === "inspect"
        ? local
        : {
            ...local,
            probe: true,
            temporaryMxc: mxc,
            readiness: "ready",
            sandbox: "workspaceWrite",
            saved: action === "mxc",
          },
    ),
  );
  render(<View />);
  await screen.findByText(/Confiance locale · inconnu/);
  expect(invoke.mock.calls.map((c) => c[1].action)).toEqual(["inspect"]);
  const persist = screen.getByRole("button", {
    name: /Configurer MXC/,
  }) as HTMLButtonElement;
  expect(persist.disabled).toBe(true);
  const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
  expect(checkbox.checked).toBe(false);
  fireEvent.click(checkbox);
  expect(invoke).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("Revérifier"));
  await waitFor(() => expect(persist.disabled).toBe(false));
  expect(invoke.mock.calls[1][1]).toMatchObject({ action: "probe", mxc: true });
  fireEvent.click(persist);
  await screen.findByText(/Réglage relu/);
  expect(invoke.mock.calls.map((c) => c[1].action)).toEqual([
    "inspect",
    "probe",
    "mxc",
  ]);
  expect(checkbox.checked).toBe(false);
});
it("RPC simulé · un refus explicite de confiance et un mode défini restent intacts", async () => {
  invoke.mockResolvedValue({
    ...local,
    profile: {
      trust: "non",
      source: "dossier",
      config: "présent",
      sandbox: "elevated",
    },
  });
  render(<View />);
  await screen.findByText(/Confiance locale · non/);
  expect(screen.queryByText(/Faire confiance à ce dossier/)).toBeNull();
  expect(screen.queryByText(/Configurer MXC/)).toBeNull();
  expect(invoke).toHaveBeenCalledTimes(1);
});
it("un profil non sûr reste bloqué en anglais, indépendamment des libellés", async () => {
  const { default: i18n } = await import("./i18n");
  await i18n.changeLanguage("en");
  try {
    invoke.mockResolvedValue({
      ...local,
      profile: { ...local.profile, config: "illisible ou non sûr" },
    });
    render(<View />);
    await screen.findByText(/Read refused/);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(invoke.mock.calls.map((c) => c[1].action)).toEqual(["inspect"]);
    cleanup();
    invoke.mockResolvedValue(local);
    render(<View />);
    await screen.findByText("Folder trust");
  } finally {
    await i18n.changeLanguage("fr");
  }
});
