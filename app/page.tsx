import { provider } from "../lib/providers.mjs";
import Workspace from "./workspace";
import { getKey } from "../lib/runtime";
export const dynamic = "force-dynamic";
export default async function Page() {
  const configured = await getKey()
    .then(provider)
    .catch(() => "demo" as const);
  return <Workspace mode={configured} />;
}
