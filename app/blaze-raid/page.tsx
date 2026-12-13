import { PwaMenuActions } from "../pwa-register";
import { BlazeRaid } from "./BlazeRaid";

export default function RaidPage() {
  return (
    <main>
      <BlazeRaid arcadeActions={<PwaMenuActions />} />
    </main>
  );
}
