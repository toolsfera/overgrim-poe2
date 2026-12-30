import {
  CLIENT_ERROR_ROUTE,
  FEEDBACK_LIMITS,
  FEEDBACK_ROUTE,
} from "../../../../ipc/ext/feedback";
import { parseJson, type Route } from "../http/router";
import type { LoadConfig } from "../http/saved-config";
import type { Feedback, FeedbackScreen } from "./feedback";

const CLIENT_ERROR_BYTES = 64 * 1024;

const screenOf = ({ searchParams }: URL): FeedbackScreen => ({
  character: searchParams.get("character") ?? "",
  appLanguage: searchParams.get("lang") ?? "",
});

export function feedbackRoutes(
  feedback: Feedback,
  loadConfig: LoadConfig,
): Route[] {
  return [
    {
      method: "GET",
      path: FEEDBACK_ROUTE,
      handle: async ({ url }) =>
        feedback.preview(await loadConfig(), screenOf(url)),
    },
    {
      method: "POST",
      path: FEEDBACK_ROUTE,
      handle: async ({ url, readText }) => {
        const draft = parseJson(await readText(FEEDBACK_LIMITS.body));
        return await feedback.send(await loadConfig(), screenOf(url), draft);
      },
    },
    {
      method: "POST",
      path: CLIENT_ERROR_ROUTE,
      handle: async ({ readText }) => {
        const message = parseJson(await readText(CLIENT_ERROR_BYTES));

        if (typeof message === "string") {
          feedback.clientError(message);
        }
      },
    },
  ];
}
