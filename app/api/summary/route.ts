import { analyze } from "../../../lib/meeting.mjs";
import { getKey, takeQuota } from "../../../lib/runtime";

export async function POST(request: Request) {
  return analyze(request, { getKey, takeQuota });
}
