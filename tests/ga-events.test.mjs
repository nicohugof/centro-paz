import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

const code = readFileSync(new URL("../assets/ga-events.js", import.meta.url), "utf8");

function load() {
  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.document = { addEventListener() {} };
  sandbox.location = { search: "" };
  vm.runInNewContext(code, sandbox, { filename: "ga-events.js" });
  return sandbox;
}

function link({ href = "", classes = "", waAction = null, text = "", zones = [] }) {
  const classSet = new Set(classes.split(/\s+/).filter(Boolean));
  return {
    getAttribute(name) {
      if (name === "href") return href;
      if (name === "data-cta") return null;
      return null;
    },
    hasAttribute(name) {
      return name === "data-wa-action" && waAction != null;
    },
    classList: { contains: (name) => classSet.has(name) },
    textContent: text,
    closest(selector) {
      return zones.some((zone) => selector.split(",").some((part) => part.trim() === zone)) ? {} : null;
    }
  };
}

test("WhatsApp del centro cuenta como lead y no arrastra el mensaje", () => {
  const { CPAZClassifyConversion } = load();
  const result = CPAZClassifyConversion(link({
    href: "https://wa.me/56965163893?text=Hola%20motivo%20cl%C3%ADnico%20ansiedad",
    classes: "btn btn-whatsapp",
    zones: [".cta-banner"]
  }));
  assert.equal(result.event, "generate_lead");
  assert.deepEqual(plain(result.params), {
    lead_type: "whatsapp",
    cta_id: "banner",
    value: 45000,
    currency: "CLP"
  });
  assert.equal(JSON.stringify(result).includes("ansiedad"), false);
  assert.equal(JSON.stringify(result).includes("text="), false);
});

test("un botón con data-wa-action no envía el motivo clínico", () => {
  const { CPAZClassifyConversion } = load();
  const result = CPAZClassifyConversion(link({
    href: "#",
    waAction: "ansiedad",
    classes: "nav-cta btn-whatsapp",
    zones: ["header"]
  }));
  assert.equal(result.params.lead_type, "whatsapp");
  assert.equal(result.params.cta_id, "nav");
  assert.equal(JSON.stringify(result).includes("ansiedad"), false);
});

test("correo de contacto cuenta como lead sin valor monetario", () => {
  const { CPAZClassifyConversion } = load();
  const result = CPAZClassifyConversion(link({
    href: "mailto:contacto.centropaz@gmail.com",
    zones: ["footer"]
  }));
  assert.deepEqual(plain(result), {
    event: "generate_lead",
    params: { lead_type: "email", cta_id: "footer" }
  });
});

test("otro WhatsApp u otro correo no se miden", () => {
  const { CPAZClassifyConversion } = load();
  assert.equal(CPAZClassifyConversion(link({ href: "https://wa.me/56911111111" })), null);
  assert.equal(CPAZClassifyConversion(link({ href: "mailto:otra@example.com" })), null);
});

test("Agendar consulta hacia el orientador es schedule_cta", () => {
  const { CPAZClassifyConversion } = load();
  const result = CPAZClassifyConversion(link({
    href: "index.html#orientador",
    classes: "nav-cta",
    text: "Agendar consulta",
    zones: [".navbar"]
  }));
  assert.deepEqual(plain(result), {
    event: "schedule_cta",
    params: { cta_id: "nav" }
  });
});

test("un botón verde que no abre WhatsApp no es lead", () => {
  const { CPAZClassifyConversion } = load();
  assert.equal(CPAZClassifyConversion(link({
    href: "sanarte.html",
    classes: "btn btn-whatsapp btn-lg"
  })), null);
});

test("el clic real llama a gtag solo con parámetros limpios", () => {
  const sandbox = load();
  const seen = [];
  sandbox.gtag = (kind, name, params) => seen.push({ kind, name, params });
  sandbox.dataLayer = [];
  const anchor = link({
    href: "https://wa.me/56965163893?text=secreto",
    classes: "whatsapp-float"
  });
  anchor.closest = () => null;
  sandbox.document = {
    addEventListener(type, handler) {
      handler({ target: { closest: () => anchor } });
    }
  };
  vm.runInNewContext(code, sandbox, { filename: "ga-events.js" });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].name, "generate_lead");
  assert.deepEqual(plain(seen[0].params), {
    cta_id: "float",
    lead_type: "whatsapp",
    value: 45000,
    currency: "CLP"
  });
  assert.equal(JSON.stringify(sandbox.dataLayer).includes("secreto"), false);
});
