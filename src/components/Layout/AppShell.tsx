import type { ReactNode } from "react";
import { WaveMark } from "../icons";
import { SettingsMenu } from "./SettingsMenu";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="app-bar">
        <span className="app-bar__brand">
          <WaveMark />
          Wavelength
        </span>
        <div className="app-bar__user">
          <SettingsMenu />
        </div>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}
