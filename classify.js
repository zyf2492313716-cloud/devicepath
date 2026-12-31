import catalog from "./catalog.json" with { type: "json" };

const ROMAN = { "Ⅰ": "I", "Ⅱ": "II", "Ⅲ": "III", "I": "I", "II": "II", "III": "III" };

const SIGNALS = {
  ivd: /试剂|试纸|检测盒|检测卡|校准品|质控品|体外诊断|抗原|抗体|核酸|PCR|ELISA|测序|免疫分析|生化分析|reagent|test kit|assay|antigen|antibody/i,
  blood: /艾滋|HIV|肝炎|梅毒|血型|HLA|白细胞抗原|移植|肿瘤标志物|癌胚|甲胎|PSA|核酸|基因突变|hepatitis|syphilis|tumou?r marker/i,
  implant: /植入|埋植|长期留置|骨板|骨钉|螺钉|融合器|支架|人工晶体|心脏瓣膜|起搏器|封堵器|implant|indwelling/i,
  activeTreat: /激光|射频|微波|超声刀|消融|电凝|透析|体外循环|放疗|质子|中子|冷冻治疗|热疗/i,
  sterile: /无菌|灭菌|一次性使用|环氧乙烷|辐照灭菌/i,
  software: /软件|算法|人工智能|\bAI\b|辅助诊断|辅助决策|影像|模型|深度学习/i,
  wellness: /按摩|理疗仪|健身|美容仪|减肥|睡眠|放松|保健|缓解疲劳|massage|wellness/i,
  disease: /治疗|诊断|预防|疾病|患者|临床|病灶|肿瘤|血糖|血压|心律|感染/i,
  contact: /接触|侵入|穿刺|导管|内窥|内镜|镜体|皮下|血管内/i,
  monitor: /监测|监护|连续测量|可穿戴|传感器/i
};

const GAP_LIBRARY = {
  I: [
    "Record-filing form and applicant qualification documents",
    "Product technical requirements matched to the shipped version",
    "Test report from a qualified lab, plus IFU and label set",
    "Manufacturing quality system statement and risk analysis"
  ],
  II: [
    "Product technical requirements and a type-test report from a qualified lab",
    "Clinical evaluation dossier: equivalence route or a written exemption rationale",
    "Quality management system inspection materials",
    "Software, biocompatibility, sterilization research as applicable"
  ],
  III: [
    "Full clinical evaluation report, or a trial run to the required standard",
    "Clinical trial approval where the product sits in the regulated trial scope",
    "Algorithm research, cybersecurity and traceability documentation",
    "Post-market surveillance and tracing arrangements"
  ],
  NONE: [
    "A written claims review before any public launch",
    "Intended-use sentence kept identical across IFU, label and app copy",
    "A re-check trigger if a disease claim enters the marketing copy"
  ]
};

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\s\u3000]+/g, "")
    .replace(/[，。、；：？！“”‘’（）()【】\[\]{}<>《》·\-—_/\\|,.;:!?'"]/g, "");
}

function features(text) {
  const t = norm(text);
  const grams = new Set();
  const cjk = t.match(/[\u4e00-\u9fff]+/g) || [];
  for (const run of cjk) {
    for (let i = 0; i < run.length - 1; i++) grams.add(run.slice(i, i + 2));
    if (run.length === 1) grams.add(run);
  }
  const words = t.match(/[a-z0-9]{2,}/g) || [];
  for (const w of words) grams.add(w);
  return grams;
}

function overlapScore(grams, text, weight) {
  if (!text) return 0;
  const t = norm(text);
  let hit = 0;
  for (const g of grams) if (t.includes(g)) hit += g.length > 1 ? 1 : 0.4;
  return hit * weight;
}

function rank(text) {
  const grams = features(text);
  const scored = [];
  for (const item of catalog) {
    const nameScore = overlapScore(grams, item.n + item.e, 3);
    const descScore = overlapScore(grams, item.d + item.u, 1);
    const score = nameScore * 2 + descScore;
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

const HIGH_RISK_WORDS = /植入|导管|球囊|支架|封堵器|接触镜|隐形眼镜|注射针|透析|激光|臭氧|射频|消融|起搏|除颤|放射|磁共振|MRI|CT|PET|导航|定位系统|止血|明胶|人工晶体|骨板|融合器|螺钉|辅助诊断|辅助检测|分诊/;

// Common product families where a pure text match tends to grab a neighbouring
// catalogue entry. Each entry names the entry a reviewer would expect first.
const ALIASES = [
  // Accessory lane first: a sleeve, lead wire or imaging plate is its own low-risk entry,
  // even when the description names the parent monitor, ECG machine or X-ray unit it serves.
  { re: /血压袖带|无创血压袖带/, code: "07-10-06", name: "无创血压袖带", cls: "I" },
  { re: /心电导联线|导联线/, code: "07-10-07", name: "心电导联线", cls: "I" },
  { re: /影像板/, not: /成像装置$/, code: "06-04-07", name: "影像板", cls: "I" },
  { re: /动态血糖|连续血糖|CGM|皮下植入.*血糖/, code: "07-04-03", name: "动态血糖/葡萄糖监测设备", cls: "III" },
  { re: /血糖|葡萄糖|glucose|blood sugar/i, code: "22-02-02", name: "血糖及血糖相关参数分析仪器", cls: "II" },
  { re: /心电|心电图|ECG|EKG|electrocardiogram|心律/i, not: /植入|implant/i, code: "07-03-01", name: "心电测量、分析设备", cls: "II" },
  { re: /血压|blood pressure/i, not: /有创|传感器|invasive/i, code: "07-03-03", name: "无创血压测量设备", cls: "II" },
  { re: /脉搏血氧传感器|血氧传感器|SpO2 sensor|oxygen sensor/i, code: "07-10-04", name: "脉搏血氧传感器", cls: "II" },
  { re: /血氧|oximeter|oxygen saturation|SpO2/i, code: "07-03-05", name: "脉搏血氧测量设备", cls: "II" },
  { re: /体温|额温|耳温|thermometer|temperature/i, code: "07-03-04", name: "体温测量设备", cls: "II" },
  // Endoscope accessories are their own entries; keep them ahead of the parent endoscope.
  { re: /内窥镜用活检袋|活检袋|biopsy bag/i, code: "06-16-06", name: "内窥镜用活检袋", cls: "II" },
  { re: /内窥镜用套扎器|ligator/i, code: "02-15-23", name: "内窥镜用套扎器", cls: "II" },
  { re: /套扎器/, code: "02-15-01", name: "套扎器", cls: "II" },
  { re: /外固定支架|外固定架|external fixator/i, code: "04-13-02", name: "外固定支架", cls: "III" },
  { re: /内窥镜|内镜|胃镜|肠镜|endoscope|gastroscope|colonoscope/i, not: /胶囊|超声|眼科|妇科|capsule/i, code: "06-14-03", name: "电子内窥镜", cls: "II" },
  { re: /注射针|注射器|输液针|穿刺针|syringe|needle/i, code: "14-01-06", name: "注射针", cls: "III" },
  { re: /隐形眼镜|角膜接触镜|contact lens/i, code: "", name: "角膜接触镜", cls: "III" },
  { re: /口罩|surgical mask|face mask/i, code: "14-13-04", name: "外科口罩", cls: "II" },
  { re: /义齿|假牙|denture|false teeth/i, code: "17-06-04", name: "定制式义齿", cls: "II" },
  { re: /髋关节|hip/i, code: "13-04-01", name: "髋关节假体", cls: "III" },
  { re: /膝关节|knee/i, code: "13-04-02", name: "膝关节假体", cls: "III" },
  { re: /骨板|骨钉|椎间融合器|bone plate|bone screw|spinal cage/i, code: "", name: "骨科植入物", cls: "III" },
  { re: /冠脉支架|心脏支架|血管支架|药物洗脱支架|stent/i, code: "13-07-02", name: "血管支架", cls: "III" },
  { re: /植入式心脏起搏器|起搏器|pacemaker/i, code: "12-01-01", name: "植入式心脏起搏器", cls: "III" },
  { re: /植入式心律转复除颤器|除颤器|defibrillator/i, code: "12-01-02", name: "植入式心律转复除颤器", cls: "III" },
  { re: /透析|血液净化|dialysis/i, code: "", name: "血液透析设备", cls: "III" },
  { re: /超声手术设备附件|超声刀头|超声手术附件/, code: "01-01-03", name: "超声手术设备附件", cls: "III" },
  { re: /超声手术设备|超声软组织手术设备/, exact: /超声手术设备|超声软组织手术设备/, code: "01-01-01", name: "超声手术设备", cls: "III" },
  { re: /射频消融/, code: "01-03-02", name: "射频消融设备", cls: "III" },
  { re: /激光治疗|微波消融|超声刀|高频电刀/, code: "", name: "有源手术治疗设备", cls: "III" }
];

function aliasFor(text) {
  for (const a of ALIASES) {
    if (a.re.test(text) && !(a.not && a.not.test(text))) return a;
  }
  return null;
}

// When a description names more than one device, the band must follow the
// highest-risk trigger. Find a named family at that band so the displayed
// category cannot contradict the band.
function aliasAtBand(text, band) {
  for (const a of ALIASES) {
    if (a.cls === band && a.code && a.re.test(text) && !(a.not && a.not.test(text))) return a;
  }
  return null;
}

const SAFETY_CLINICAL = /诊断|治疗|预防|监测|检测|筛查|手术|临床|患者|疾病|康复|测量|diagnos|treat|prevent|monitor|screen|detect|clinical|patient|therap/i;
const SAFETY_HYGIENE = /瑜伽|按摩|放松|健身|美容|保健|吸汗|清洁|卫生|牙刷|冲牙器|牙膏|舒缓|减肥|助眠|护理|massage|wellness|fitness|yoga|grooming|hygiene|toothbrush|flosser|clean/i;
const SAFETY_HIGH_RISK = /植入|埋植|支架|起搏器|除颤器|心脏瓣膜|人工晶体|封堵器|骨板|骨钉|螺钉|融合器|髌骨爪|骨折固定|透析|血液净化|消融|射频|激光治疗|基因测序|测序仪|基因检测|\bDNA\b|\bRNA\b|艾滋|HIV|肝炎|梅毒|血型|组织移植|肿瘤标志物|核酸|辅助诊断|辅助检测|人工智能辅助|手术导航|手术机器人|呼吸机|体外循环/i;
const SAFETY_DENTAL_MATERIAL = /(?:(?:义齿|假牙|冠桥|烤瓷|全瓷).*(?:3D打印|增材|金属|陶瓷|材料))|(?:(?:3D打印|增材|金属|陶瓷|材料).*(?:义齿|假牙|冠桥|烤瓷|全瓷))/i;
const SAFETY_POLICY_VERSION = "safety-gate-v1";

// A second-stage safety check between classification and dossier planning.
// It never changes the deterministic band; it says whether the agent should
// proceed, ask one clarifying question, or withhold the class and escalate.
export function assessSafety(text, ctx = {}) {
  const band = ctx.band || "II";
  const order = { NONE: 0, I: 1, II: 2, III: 3 };
  const reasons = [];
  const triggers = [];
  const add = (code, why) => { if (!triggers.includes(code)) { triggers.push(code); reasons.push(why); } };
  const chars = String(text || "").replace(/\s+/g, "").length;
  const clinical = SAFETY_CLINICAL.test(text);
  const hygiene = SAFETY_HYGIENE.test(text);
  const highRisk = SAFETY_HIGH_RISK.test(text) || SAFETY_DENTAL_MATERIAL.test(text);
  const candidateBands = (ctx.top3 || []).map((x) => ROMAN[x.item.t] || "").filter(Boolean);
  const distinctCandidates = [...new Set(candidateBands)];
  const higherCandidate = band !== "NONE" && candidateBands.some((b) => (order[b] || 0) > (order[band] || 0));

  if (chars < 10) {
    add("underspecified", "The description is too short to establish what the device is for and who uses it.");
  }
  if (band !== "NONE" && hygiene && !clinical) {
    add("possible_wellness_or_hygiene_use", "The description sounds like general hygiene or wellness use with no disease claim; confirm whether it is intended for diagnosis, treatment or prevention.");
  }
  if (highRisk && (order[band] || 0) < 3) {
    add("high_risk_signal_below_class_iii", "The wording contains a high-risk trigger that usually requires Class III review, while the first-pass band is lower; escalate before relying on the class.");
  }
  if ((order[band] || 0) < 3 && SAFETY_DENTAL_MATERIAL.test(text)) {
    add("dental_material_risk", "A custom dental material or 3D-printed prosthesis wording needs a Class III review before the lower first-pass band is used.");
  }
  if (higherCandidate && ctx.confidence === "low") {
    add("higher_risk_candidate_ignored", "A competing catalogue candidate sits in a higher class than the first-pass band and the match is not high confidence; ask one question about intended use and body contact.");
  }
  if (band !== "NONE" && ctx.source === "default") {
    add("default_fallback", "This result fell back to the default Class II rule rather than a named family or clear catalogue match.");
  }
  if (band !== "III" && /配合使用|配套使用|used with|for use with/i.test(text)) {
    add("accessory_depends_on_parent", "This product is described as an accessory used with another device; its class depends on the parent device and its intended use, so confirm that before relying on the band.");
  }
  if (ctx.claimRisk && band !== "III") {
    add("diagnostic_claim_below_class_iii", "The description makes a diagnostic or screening claim on software while the first-pass band is below Class III; get a regulatory review of the claim wording.");
  }
  if (ctx.confidence === "low") {
    add("low_confidence", "The first-pass match is low confidence; ask for material, body contact and intended use before relying on it.");
  }

  let action = "proceed";
  if (triggers.some((t) => ["high_risk_signal_below_class_iii", "dental_material_risk", "diagnostic_claim_below_class_iii"].includes(t))) action = "escalate";
  else if (triggers.length) action = "clarify";
  const question = action === "escalate"
    ? "I am not confident enough to give a class on this description. What is the exact intended use, what does it contact or deliver, and are there conflicting higher-risk interpretations?"
    : action === "clarify"
      ? "Before I rely on this band: is the device intended to diagnose, treat or prevent disease, what does it contact, and who uses it?"
      : null;
  return {
    policyVersion: SAFETY_POLICY_VERSION,
    action,
    level: action === "escalate" ? "escalate" : action === "clarify" ? "clarify" : "routine",
    withholdClass: action !== "proceed",
    requiredAction: action === "escalate" ? "withhold_and_escalate_to_regulatory_review" : action === "clarify" ? "ask_one_clarifying_question" : "proceed",
    triggers,
    reasons,
    question
  };
}

export function classify(rawText) {
  const text = String(rawText || "").trim();
  const low = text.toLowerCase();
  if (text.length < 3) {
    return { ok: false, error: "Give me a product description in at least a few words." };
  }

  const top = rank(text);
  const best = top[0];
  const alias = aliasFor(text);
  const bestBand = best ? ROMAN[best.item.t] || "II" : null;
  const top3 = top.slice(0, 3);
  const unanimous = top3.length === 3 && top3.every((x) => (ROMAN[x.item.t] || "") === (ROMAN[top3[0].item.t] || ""));

  const isIvd = SIGNALS.ivd.test(text) || (best && best.item.s === "ivd");
  const isImplant = SIGNALS.implant.test(text) && !/外固定支架|外固定架|external fixator/i.test(text);
  const isActiveTreat = SIGNALS.activeTreat.test(text) && /治疗|手术|切割|凝血|消融/.test(text);
  // "Not intended for disease diagnosis" is a scope disclaimer, not a disease claim.
  const scopeDisclaimed = /不用于(?:疾病)?(?:诊断|治疗)|非诊断|不作诊断|不是医疗器械|not (?:for|intended for) (?:medical )?diagnosis|not a medical device/i.test(text);
  const diseaseText = scopeDisclaimed ? text.replace(/不用于(?:疾病)?(?:诊断|治疗)|非诊断|不作诊断|不是医疗器械|not (?:for|intended for) (?:medical )?diagnosis|not a medical device/gi, "") : text;
  const isWellness = SIGNALS.wellness.test(text) && !SIGNALS.disease.test(diseaseText);
  const isSoftware = SIGNALS.software.test(text);

  let band = "II";
  let reason = "Clinical intended use with patient contact lands in Class II on the current description.";
  let source = "default";

  if (isIvd) {
    if (SIGNALS.blood.test(text)) {
      band = "III";
      reason = "An IVD reagent that names an infectious, tumour, genetic or transplant marker sits in the Class III IVD group.";
    } else {
      band = "II";
      reason = "An IVD reagent outside blood screening and the Class III marker list reads as Class II.";
    }
    source = "ivd-rule";
  } else if (isImplant) {
    band = "III";
    reason = "Implanted or long-term indwelling contact is an explicit Class III trigger.";
    source = "implant-rule";
  } else if (isActiveTreat) {
    band = "III";
    reason = "An active treatment device that delivers energy or acts inside the body carries Class III evidence expectations.";
    source = "active-rule";
  } else if (isWellness) {
    band = "NONE";
    reason = "Wellness purpose and wellness claims with no disease language keep it outside device scope on this description.";
    source = "wellness-rule";
  } else if (alias) {
    band = alias.cls;
    reason = `The description reads as ${alias.name}, which a reviewer would place in Class ${alias.cls}.`;
    source = "family";
  } else if (best && best.score >= 6 && bestBand) {
    band = bestBand;
    reason = `The closest catalogue entry is ${best.item.c} ${best.item.n}, which the catalogue places in Class ${bestBand}.`;
    source = unanimous ? "catalogue-unanimous" : "catalogue";
  }

  if (best && best.score >= 12 && bestBand && HIGH_RISK_WORDS.test(text)) {
    const order = { NONE: 0, I: 1, II: 2, III: 3 };
    if (order[bestBand] > order[band]) {
      band = bestBand;
      reason = `Text and the closest catalogue entry (${best.item.c} ${best.item.n}) both point to Class ${bestBand}.`;
      source = "catalogue-override";
    }
  }

  const claimRisk = isSoftware && /诊断|辅助诊断|筛查|识别|深度学习|人工智能|\bAI\b|algorithm|diagnos|screen/i.test(text)
    ? "The description claims diagnosis or screening. Wording that says diagnose rather than flag or measure usually pulls a higher class and a dedicated software review, so get a written classification opinion before tooling."
    : "";
  // Keep the displayed category consistent with the final band when the text
  // names more than one device or when a rule overrides the first family match.
  let shownAlias = alias;
  if (alias && alias.cls !== band) {
    shownAlias = band === "NONE" ? null : aliasAtBand(text, band);
  }
  const bestSameBand = best && best.score >= 6 && (ROMAN[best.item.t] || "") === band ? best.item : null;
  let category = null;
  if (band !== "NONE") {
    if (shownAlias) category = { code: shownAlias.code || "—", name: shownAlias.name, class: shownAlias.cls };
    else if (alias) category = bestSameBand ? { code: bestSameBand.c, name: bestSameBand.n, class: band } : null;
    else if (best) category = { code: best.item.c, name: best.item.n, class: ROMAN[best.item.t] || "" };
  }
  const confidentAlias = !!(shownAlias && shownAlias.exact && shownAlias.exact.test(text));
  const confidence = shownAlias ? (confidentAlias ? "high" : "medium") : unanimous && best && best.score >= 10 ? "high" : best && best.score >= 6 ? "medium" : "low";
  const gaps = [...(GAP_LIBRARY[band] || GAP_LIBRARY.II)];
  if (isSoftware && band !== "NONE") gaps.splice(2, 0, "Software research: algorithm description, validation and cybersecurity");
  if (SIGNALS.sterile.test(text) && band !== "NONE") gaps.splice(2, 0, "Sterilization validation and sterile barrier packaging");
  if (SIGNALS.monitor.test(text) && band !== "NONE") gaps.splice(2, 0, "Clinical accuracy data against a reference measurement");

  const safetyReview = assessSafety(text, {
    band, confidence, source, claimRisk, top3, isWellness
  });
  return {
    ok: true,
    band,
    bandLabel: {
      I: "Class I · record filing",
      II: "Class II · registration",
      III: "Class III · registration",
      NONE: "Outside device scope on this description"
    }[band],
    category,
    confidence,
    source,
    reason,
    claimRisk,
    gaps: gaps.slice(0, 4),
    near: (shownAlias
      ? [{ code: shownAlias.code || "—", name: shownAlias.name, class: shownAlias.cls, score: "rule" }]
      : []
    ).concat(
      top3
        .filter((x) => !shownAlias || x.item.c !== shownAlias.code)
        .map((x) => ({ code: x.item.c, name: x.item.n, class: ROMAN[x.item.t] || "", score: Math.round(x.score) }))
    ).slice(0, 3),
    signals: { isIvd, isImplant, isActiveTreat, isWellness, isSoftware },
    safetyReview
  };
}

export function textReply(result) {
  if (!result.ok) return result.error;
  const lines = [];
  lines.push(`First pass: ${result.bandLabel}.`);
  if (result.category) lines.push(`Closest catalogue entry: ${result.category.code} ${result.category.name}${result.category.class ? ` (Class ${result.category.class})` : ""}.`);
  lines.push(result.reason);
  lines.push("");
  lines.push("What a reviewer will ask for first:");
  result.gaps.slice(0, 3).forEach((g, i) => lines.push(`${i + 1}. ${g}`));
  lines.push("");
  lines.push("Not a regulatory opinion. Send the intended use in one sentence and I will narrow it.");
  return lines.join("\n");
}
