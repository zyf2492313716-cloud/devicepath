// Read-only actions DevicePath shares with other agent sites through its action bridge.
// The bridge frame has no page, so this module holds its own stateless precheck state for
// the calls made during one peer composition.
import { classify } from "../classify.js";

let lastQuery = "";
let lastResult = null;

class BridgeActions {
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.classifyDeviceAction());
    actions.register(BridgeActions.getPrecheckStateAction());
  }

  static classifyDeviceAction() {
    return {
      name: "classify_device",
      description: "Run the deterministic NMPA precheck on one device description. Returns ok true with band, bandLabel, category {code,name,class}, confidence, source, reason, claimRisk, gaps[], near[] and safetyReview {action, withholdClass, requiredAction, reasons, question}, or ok false with an error when the description is too short. This shared bridge copy is stateless except for the latest call made through this bridge.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 3,
            maxLength: 1200,
            description: "The device and its intended use, in the caller's words. Include material, body contact, claims or software role when known."
          }
        }
      },
      execute(args) {
        const t = String(args.text || "").trim();
        lastQuery = t;
        lastResult = t.length < 3
          ? { ok: false, error: "Describe the device in at least a few words." }
          : t.length > 1200
            ? { ok: false, error: "Keep the description under 1200 characters." }
            : classify(t);
        return lastResult;
      }
    };
  }

  static getPrecheckStateAction() {
    return {
      name: "get_precheck_state",
      description: "Read the latest precheck made through this bridge: the query, the last ok result or null, and five sample device descriptions. Call it after classify_device when a brief needs the current result.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute() {
        return {
          query: lastQuery,
          hasResult: !!(lastResult && lastResult.ok),
          result: lastResult && lastResult.ok ? lastResult : null,
          sampleQueries: [
            "Home-use blood glucose meter with test strips",
            "AI software that detects lung nodules on CT scans",
            "Drug-eluting coronary stent implanted in the artery",
            "Massage gun for muscle relaxation",
            "IVD reagent for HIV antibody screening in donated blood"
          ]
        };
      }
    };
  }
}

export const registerActions = BridgeActions.registerActions;
