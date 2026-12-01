import { AccountPage } from "./AccountPage";
import { QueuePage } from "./QueuePage";
import { usePage } from "./route";

export function App() {
  return usePage() === "account" ? <AccountPage /> : <QueuePage />;
}
