/* Copyright © 2026 Gateway Information Group LLC. All rights reserved. */
(function () {
  "use strict";

  const edition = "1.0.0";
  const roles = {
    employee: "Employee",
    security: "Security reviewer",
    administrator: "Administrator",
  };

  const sources = {
    "vendor-intake-policy": {
      title: "Software Vendor Intake",
      version: "1.2",
      section: "§2 · Request and approval",
      excerpt: "The request owner sends the purchase scope and data-use summary to the purchasing coordinator. The coordinator records the decision in the vendor register before the owner commits to the purchase.",
    },
    "security-evidence-policy": {
      title: "Vendor Evidence Handling",
      version: "2.0",
      section: "§3 · Evidence review",
      excerpt: "Security reviewers and administrators may examine the evidence packet within the vendor review process. Other staff request a review through the purchasing coordinator instead of handling the evidence directly.",
    },
  };

  const scenarios = {
    "vendor-intake": {
      question: "How does a new software vendor get approved?",
      answer: "Send the purchase scope and data-use summary to the purchasing coordinator. Wait for the approval decision to appear in the vendor register before committing to the purchase.",
      citationIds: ["vendor-intake-policy"],
    },
    "evidence-access": {
      question: "Who can review a vendor's security evidence?",
      answer: "Security reviewers and administrators can examine the evidence packet as part of the vendor review. Other staff can request a review through the purchasing coordinator.",
      citationIds: ["security-evidence-policy"],
      minimumRoles: ["security", "administrator"],
      referral: "For this role, the demo withholds the evidence answer. Ask the purchasing coordinator to route a review request.",
    },
    "unsupported-retention": {
      question: "How long must vendor evidence be retained?",
      answer: "The fictional excerpts do not specify a retention period. Confirm the applicable schedule with the policy owner before making a retention decision.",
      citationIds: [],
    },
  };

  function review(questionId, role) {
    if (!Object.hasOwn(scenarios, questionId) || !Object.hasOwn(roles, role)) {
      throw new RangeError("Choose a listed question and simulated role.");
    }

    const scenario = scenarios[questionId];
    const withheld = scenario.minimumRoles && !scenario.minimumRoles.includes(role);
    const citationIds = withheld ? [] : scenario.citationIds;
    const citations = citationIds.map((id) => {
      const { title, version, section } = sources[id];
      return { id, title, version, section };
    });

    return {
      questionId,
      question: scenario.question,
      role,
      status: withheld ? "Withheld" : citations.length ? "Answered" : "Needs review",
      answer: withheld ? scenario.referral : scenario.answer,
      citations,
    };
  }

  function exportDecision(questionId, role) {
    const decision = review(questionId, role);
    if (role !== "administrator") {
      return { allowed: false, report: null };
    }
    return {
      allowed: true,
      report: {
        project: "Policy Navigator",
        edition,
        synthetic: true,
        decision,
      },
    };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { review, exportDecision };
  }
  if (typeof document === "undefined") return;

  const question = document.getElementById("question");
  const role = document.getElementById("role");
  const status = document.getElementById("answer-status");
  const answer = document.getElementById("answer");
  const citations = document.getElementById("citations");
  const noCitations = document.getElementById("no-citations");
  const exportButton = document.getElementById("export-report");
  const exportStatus = document.getElementById("export-status");
  const excerpts = document.getElementById("policy-excerpts");
  let lastDecision = null;

  const make = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  };

  for (const [id, source] of Object.entries(sources)) {
    const article = document.createElement("article");
    article.id = id;
    article.tabIndex = -1;
    const heading = make("h3", source.title);
    const meta = make("p", "Version " + source.version + " · " + source.section);
    meta.className = "muted";
    article.append(heading, meta, make("p", source.excerpt));
    excerpts.append(article);
  }

  function resetReview() {
    lastDecision = null;
    answer.textContent = "Review the selected question and role to see the decision.";
    citations.replaceChildren();
    citations.hidden = true;
    noCitations.hidden = false;
    noCitations.textContent = "Citations appear with supported answers.";
    exportButton.disabled = true;
    exportStatus.textContent = "An administrator can export a reviewed decision in this example.";
    status.textContent = "Ready";
  }

  function showReview() {
    const decision = review(question.value, role.value);
    lastDecision = decision;
    answer.textContent = decision.answer;

    const links = decision.citations.map((citation) => {
      const item = document.createElement("li");
      const label = citation.title + " · Version " + citation.version + " · " + citation.section;
      const link = make("a", label);
      link.href = "#" + citation.id;
      item.append(link);
      return item;
    });
    citations.replaceChildren(...links);
    citations.hidden = links.length === 0;
    noCitations.hidden = links.length > 0;
    noCitations.textContent = "No citations accompany this decision.";
    exportButton.disabled = decision.role !== "administrator";
    exportStatus.textContent = exportButton.disabled
      ? "Export is unavailable for the selected role."
      : "Download the current fictional decision as JSON.";
    status.textContent = decision.status;
  }

  question.addEventListener("change", resetReview);
  role.addEventListener("change", resetReview);
  document.getElementById("ask").addEventListener("click", showReview);
  exportButton.addEventListener("click", () => {
    if (!lastDecision || lastDecision.questionId !== question.value || lastDecision.role !== role.value) return;
    const result = exportDecision(question.value, role.value);
    if (!result.allowed) return;

    const payload = JSON.stringify(result.report, null, 2) + "\n";
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "policy-navigator-reviewer-report.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    exportStatus.textContent = "Download requested. Check your browser downloads.";
  });
}());
