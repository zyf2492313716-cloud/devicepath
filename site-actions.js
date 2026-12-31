// Registers DevicePath's own operations with the agent runtime.
import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.classifyDeviceAction());
    actions.register(SiteActions.getPrecheckStateAction());
  }

  static classifyDeviceAction() {
    return {
      name: "classify_device",
      description: "Run the deterministic NMPA precheck on one device description. Call this whenever the visitor describes a device or asks for its class, catalogue entry, dossier first steps or claim risk. The result is computed locally from the bundled 3,022-entry catalogue and also updates the visible brief on the page. Returns ok true with band, bandLabel, category {code,name,class}, confidence, source, reason, claimRisk, gaps[], near[] and safetyReview {action, withholdClass, requiredAction, reasons, question}, or ok false with an error when the description is too short.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 3,
            maxLength: 1200,
            description: "The device and its intended use, in the visitor's words. Include material, body contact, claims or software role when known."
          }
        }
      },
      execute(args) {
        return App.page.classify(args.text);
      }
    };
  }

  static getPrecheckStateAction() {
    return {
      name: "get_precheck_state",
      description: "Read the precheck currently shown on the page: the query, the last ok result or null, and five sample device descriptions the engine handles. Call it before answering about 'this result' or when the visitor asks what they should try next.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute() {
        return App.page.getState();
      }
    };
  }
}

export const registerActions = SiteActions.registerActions;
