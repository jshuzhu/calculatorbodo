// Tabs & Views
const tabHumanizer = document.getElementById('tab-humanizer');
const tabTester = document.getElementById('tab-tester');
const viewHumanizer = document.getElementById('view-humanizer');
const viewTester = document.getElementById('view-tester');

// Buttons & Toolbars
const humanizeBtn = document.getElementById('humanize-btn');
const scanBtn = document.getElementById('scan-btn');
const modeSelect = document.getElementById('mode-select');
const intensitySlider = document.getElementById('intensity-slider');
const intensityLabel = document.getElementById('intensity-label');

const pasteInputBtn = document.getElementById('paste-input-btn');
const copyOutputBtn = document.getElementById('copy-output-btn');
const pasteTesterBtn = document.getElementById('paste-tester-btn');

// Text Panels
const aiInput = document.getElementById('ai-input');
const renderedOutput = document.getElementById('rendered-output');
const testerInput = document.getElementById('tester-input');
const testerHighlightedOutput = document.getElementById('tester-highlighted-output');

// Counters & Flow Maps
const inputCharCount = document.getElementById('input-char-count');
const outputCharCount = document.getElementById('output-char-count');
const flowMap = document.getElementById('flow-map');

// Stats Elements
const statAvgLen = document.getElementById('stat-avg-len');
const statPatternMatch = document.getElementById('stat-pattern-match');
const humanizerSuggestions = document.getElementById('humanizer-suggestions');

// Dials & Statistics
const aiGauge = document.getElementById('ai-gauge');
const aiGaugeText = document.getElementById('ai-gauge-text');
const perpGauge = document.getElementById('perplexity-gauge');
const perpGaugeText = document.getElementById('perplexity-gauge-text');
const burstGauge = document.getElementById('burstiness-gauge');
const burstGaugeText = document.getElementById('burstiness-gauge-text');

// Verdicts
const testerVerdict = document.getElementById('tester-verdict');
const testerScoreAi = document.getElementById('tester-score-ai');
const testerScorePerp = document.getElementById('tester-score-perp');
const testerScoreBurst = document.getElementById('tester-score-burst');
const testerWarningsCount = document.getElementById('tester-warnings-count');
const testerWarningsList = document.getElementById('tester-warnings-list');

// Tooltip popup
const tooltip = document.getElementById('synonym-tooltip');
const tooltipList = document.getElementById('synonym-list');

// Log of word replacements
let replacementsLog = [];

// Dictionary
const synonymDB = {
  "important": ["crucial", "pivotal", "paramount", "weighty", "key"],
  "essential": ["vital", "indispensable", "critical", "needed", "basic"],
  "furthermore": ["moreover", "besides", "what's more", "additionally"],
  "moreover": ["furthermore", "besides", "additionally", "in addition"],
  "demonstrates": ["shows", "highlights", "illustrates", "proves", "reveals"],
  "crucial": ["critical", "pivotal", "key", "important", "vital"],
  "fostering": ["nurturing", "promoting", "cultivating", "encouraging"],
  "tapestry": ["mosaic", "complex mix", "network", "web", "diversity"],
  "testament": ["proof", "tribute", "evidence", "witness", "sign"],
  "challenging": ["tough", "hard", "demanding", "difficult"],
  "foster": ["nurture", "build", "promote", "cultivate", "grow"],
  "ensure": ["make sure", "guarantee", "secure", "safeguard"],
  "utilize": ["use", "employ", "apply"],
  "significant": ["major", "substantial", "notable", "meaningful"],
  "implement": ["put in place", "execute", "apply", "carry out"],
  "transform": ["reshape", "revamp", "alter", "modify"],
  "enhance": ["improve", "boost", "upgrade", "strengthen"],
  "rapidly": ["swiftly", "quickly", "fast"],
  "methodology": ["approach", "method", "process", "system"],
  "concerning": ["about", "regarding", "on"],
  "delve": ["dive", "explore", "examine", "go deep"],
  "pivotal": ["crucial", "vital", "central", "critical", "key"],
  "elevate": ["raise", "lift", "boost", "improve"],
  "unlock": ["reveal", "unleash", "access", "open up"]
};

const humanAnchors = [
  "Truth be told, ",
  "Essentially, ",
  "To be fair, ",
  "Let's face it: ",
  "Granted, ",
  "As it turns out, ",
  "Interestingly enough, "
];

// Tabs Navigation Event Handlers
tabHumanizer.addEventListener('click', () => {
  tabHumanizer.classList.add('active');
  tabTester.classList.remove('active');
  viewHumanizer.style.display = 'grid';
  viewTester.style.display = 'none';
});

tabTester.addEventListener('click', () => {
  tabTester.classList.add('active');
  tabHumanizer.classList.remove('active');
  viewTester.style.display = 'grid';
  viewHumanizer.style.display = 'none';
});

// Real-time Text Counter parser
function getCounterText(text) {
  if (!text.trim()) return "0 characters | 0 words | 0 sentences";
  const words = text.split(/\s+/).filter(w => w.length > 0).length;
  const sentences = (text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text]).filter(s => s.trim().length > 0).length;
  return `${text.length} characters | ${words} words | ${sentences} sentences`;
}

aiInput.addEventListener('input', () => {
  inputCharCount.textContent = getCounterText(aiInput.value);
});

intensitySlider.addEventListener('input', () => {
  const levels = ["Mild", "Balanced", "Wild"];
  intensityLabel.textContent = levels[intensitySlider.value - 1];
});

// Clipboard functions
pasteInputBtn.addEventListener('click', async () => {
  try {
    const txt = await navigator.clipboard.readText();
    aiInput.value = txt;
    inputCharCount.textContent = getCounterText(txt);
  } catch (e) {
    console.warn("Clipboard access rejected", e);
  }
});

pasteTesterBtn.addEventListener('click', async () => {
  try {
    const txt = await navigator.clipboard.readText();
    testerInput.value = txt;
  } catch (e) {
    console.warn("Clipboard access rejected", e);
  }
});

copyOutputBtn.addEventListener('click', async () => {
  try {
    const rawText = renderedOutput.textContent;
    if (!rawText || rawText.startsWith("Your humanized text")) return;
    await navigator.clipboard.writeText(rawText);
    copyOutputBtn.textContent = "✓ Copied";
    setTimeout(() => {
      copyOutputBtn.textContent = "✂️ Copy";
    }, 1500);
  } catch (e) {
    console.warn("Clipboard copy rejected", e);
  }
});

// Humanize logic
function humanizeParagraphs(text, mode, intensity) {
  const paragraphs = text.split(/\n+/).filter(p => p.trim().length > 0);
  
  const mappedParagraphs = paragraphs.map(para => {
    let sentences = para.match(/[^.!?]+[.!?]+(\s|$)/g) || [para];
    
    // Split long sentences
    let splitSentences = [];
    sentences.forEach(s => {
      const trimmed = s.trim();
      const wordCount = trimmed.split(/\s+/).length;
      if (wordCount > 24 && trimmed.includes(", ")) {
        const splitIdx = trimmed.indexOf(", ");
        const firstHalf = trimmed.substring(0, splitIdx) + ".";
        let secondHalf = trimmed.substring(splitIdx + 2);
        if (secondHalf.length > 0) {
          secondHalf = secondHalf.charAt(0).toUpperCase() + secondHalf.slice(1);
          splitSentences.push(firstHalf);
          splitSentences.push(secondHalf);
          return;
        }
      }
      splitSentences.push(trimmed);
    });

    // Map sentences
    const rewritten = splitSentences.map((sent, index) => {
      let cleanSent = sent.trim();
      if (!cleanSent) return "";

      // Conjunction anchors injection
      if (index === 0 && Math.random() < 0.5) {
        const pre = humanAnchors[Math.floor(Math.random() * humanAnchors.length)];
        cleanSent = pre + cleanSent.charAt(0).toLowerCase() + cleanSent.slice(1);
      }

      // Clause swaps
      if (cleanSent.includes(", although ") || cleanSent.includes(", while ")) {
        const pattern = cleanSent.includes(", although ") ? ", although " : ", while ";
        const parts = cleanSent.split(pattern);
        if (parts.length === 2) {
          const connector = pattern.trim().replace(",", "");
          const punct = cleanSent.match(/[.!?]$/)?.[0] || ".";
          let p1 = parts[0];
          let p2 = parts[1].replace(/[.!?]$/, "");
          
          p2 = p2.charAt(0).toUpperCase() + p2.slice(1);
          p1 = p1.charAt(0).toLowerCase() + p1.slice(1);
          cleanSent = `${connector.charAt(0).toUpperCase() + connector.slice(1)} ${p2}, ${p1}${punct}`;
        }
      }

      // Cleanup transitions
      cleanSent = cleanSent.replace(/It is important to note that /gi, "");
      cleanSent = cleanSent.replace(/Furthermore, /gi, "Moreover, ");
      cleanSent = cleanSent.replace(/In conclusion, /gi, "Ultimately, ");

      // Token synonyms replacements
      const words = cleanSent.split(/\s+/);
      const outputWords = words.map(w => {
        const rootWord = w.toLowerCase().replace(/[^a-z]/g, "");
        if (synonymDB[rootWord] && Math.random() < (intensity * 0.35)) {
          const suggestions = synonymDB[rootWord];
          const chosen = suggestions[Math.floor(Math.random() * suggestions.length)];
          
          let replaced = chosen;
          if (w.charAt(0) === w.charAt(0).toUpperCase()) {
            replaced = chosen.charAt(0).toUpperCase() + chosen.slice(1);
          }
          
          const cleanIdx = w.toLowerCase().indexOf(rootWord);
          const prefix = cleanIdx !== -1 ? w.substring(0, cleanIdx) : "";
          const suffix = cleanIdx !== -1 ? w.substring(cleanIdx + rootWord.length) : "";
          
          replacementsLog.push({
            original: rootWord,
            word: replaced,
            alternatives: suggestions
          });
          
          return prefix + `<span class="diff-added" data-index="${replacementsLog.length - 1}">${replaced}</span>` + suffix;
        }
        return w;
      });

      return outputWords.join(" ");
    });

    return rewritten.join(" ");
  });

  return mappedParagraphs.join("\n\n");
}

// Metrics Engine
function calculateMetrics(txt) {
  if (!txt.trim()) return { ai: 0, perp: 0, burst: 0, lengths: [] };
  
  const sentences = txt.match(/[^.!?]+[.!?]+(\s|$)/g) || [txt];
  const words = txt.split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return { ai: 0, perp: 0, burst: 0, lengths: [] };

  // Perplexity lookup
  let matches = 0;
  words.forEach(w => {
    const clean = w.toLowerCase().replace(/[^a-z]/g, "");
    if (Object.values(synonymDB).flat().includes(clean)) {
      matches++;
    }
  });

  const perp = Math.min(99, Math.round((matches / words.length) * 150) + 30);

  // Burstiness deviation
  const lengths = sentences.map(s => s.split(/\s+/).filter(w => w.length > 0).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);
  
  const burst = Math.min(99, Math.round(stdDev * 10));
  const aiVal = Math.max(1, Math.min(99, 100 - Math.round((perp * 0.5) + (burst * 0.5))));

  return {
    ai: aiVal,
    perp: perp,
    burst: burst,
    lengths: lengths
  };
}

// Optimization Suggestions Engine
function generateSuggestions(text, lengths) {
  humanizerSuggestions.innerHTML = "";
  
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let hasSuggestions = false;
  
  sentences.forEach((sent, idx) => {
    const clean = sent.trim();
    if (!clean) return;
    
    const wordCount = lengths[idx] || clean.split(/\s+/).length;
    let reasons = [];
    let advice = [];
    
    // Suggestion Trigger 1: Flat/Standard AI Sentence length (12-18 words)
    if (wordCount >= 12 && wordCount <= 18) {
      reasons.push(`Highly predictable AI sentence length (${wordCount} words)`);
      advice.push("Split this sentence into two shorter, active thoughts to increase burstiness variation.");
    }
    
    // Suggestion Trigger 2: Cliché vocabulary lookup
    clichés.forEach(c => {
      const reg = new RegExp(`\\b${c}\\b`, 'gi');
      if (reg.test(clean)) {
        reasons.push(`Contains typical AI-overused keyword: "${c}"`);
        const alternatives = synonymDB[c] || ["alternative wording"];
        advice.push(`Swap "${c}" with a low-probability human word like "${alternatives.slice(0, 3).join('/')}".`);
      }
    });
    
    // Render suggestion if flagged
    if (reasons.length > 0) {
      hasSuggestions = true;
      const suggestionCard = document.createElement('div');
      suggestionCard.style.padding = "0.75rem";
      suggestionCard.style.background = "var(--bg-tertiary)";
      suggestionCard.style.borderRadius = "var(--radius-sm)";
      suggestionCard.style.borderLeft = "3px solid var(--color-warning)";
      
      suggestionCard.innerHTML = `
        <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 0.25rem;">Sentence ${idx + 1}</div>
        <div style="font-size: 0.75rem; color: #fca5a5; margin-bottom: 0.25rem;">⚠️ ${reasons.join(', ')}</div>
        <div style="font-size: 0.75rem; color: var(--text-secondary); line-height: 1.4;">💡 <strong>Rewrite Tip:</strong> ${advice.join(' ')}</div>
      `;
      humanizerSuggestions.appendChild(suggestionCard);
    }
  });
  
  if (!hasSuggestions) {
    humanizerSuggestions.innerHTML = `<div style="color: var(--color-success); font-size: 0.8rem;">🎉 Good variety! No predictable AI patterns detected in the sentence flow.</div>`;
  }
}

// Update Charts & Visualizers
function renderCharts(metrics) {
  const setOffset = (circle, score) => {
    if (!circle) return;
    const r = parseFloat(circle.getAttribute('r')) || 36;
    const circ = 2 * Math.PI * r;
    const offset = circ - (score / 100) * circ;
    circle.style.strokeDashoffset = offset;
  };

  setOffset(aiGauge, metrics.ai);
  aiGaugeText.textContent = `${metrics.ai}%`;
  
  if (metrics.ai > 50) {
    aiGauge.style.stroke = "var(--color-danger)";
  } else if (metrics.ai > 20) {
    aiGauge.style.stroke = "var(--color-warning)";
  } else {
    aiGauge.style.stroke = "var(--color-success)";
  }

  setOffset(perpGauge, metrics.perp);
  perpGaugeText.textContent = `${metrics.perp}%`;

  setOffset(burstGauge, metrics.burst);
  burstGaugeText.textContent = `${metrics.burst}%`;

  // Update statistics texts
  if (metrics.lengths.length > 0) {
    const avgLen = Math.round(metrics.lengths.reduce((a,b)=>a+b, 0) / metrics.lengths.length);
    statAvgLen.textContent = `${avgLen} words`;
    
    // Pattern match = % of sentences falling inside AI 12-18 word range
    const matches = metrics.lengths.filter(l => l >= 12 && l <= 18).length;
    const patternPercentage = Math.round((matches / metrics.lengths.length) * 100);
    statPatternMatch.textContent = `${patternPercentage}%`;
    statPatternMatch.style.color = patternPercentage > 40 ? "var(--color-danger)" : "var(--color-success)";
  }

  // Draw flow map
  flowMap.innerHTML = "";
  metrics.lengths.forEach((len, idx) => {
    const el = document.createElement('div');
    el.className = 'sentence-node';
    if (len > 15) {
      el.classList.add('long');
    } else if (len > 8) {
      el.classList.add('medium');
    } else {
      el.classList.add('short');
    }
    el.title = `Sentence ${idx + 1}: ${len} words`;
    flowMap.appendChild(el);
  });
}

// Tooltip setups
function bindSynonymTooltips() {
  document.querySelectorAll('.diff-added').forEach(element => {
    element.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(element.getAttribute('data-index'));
      const item = replacementsLog[idx];
      if (!item) return;

      const rect = element.getBoundingClientRect();
      const parentRect = renderedOutput.getBoundingClientRect();
      
      tooltip.style.left = `${rect.left - parentRect.left + renderedOutput.scrollLeft}px`;
      tooltip.style.top = `${rect.bottom - parentRect.top + renderedOutput.scrollTop + 10}px`;
      tooltip.style.display = 'block';

      tooltipList.innerHTML = "";
      item.alternatives.forEach(alt => {
        const option = document.createElement('div');
        option.className = 'synonym-item';
        option.innerHTML = `<span>${alt}</span><span class="synonym-score high">bypass</span>`;
        option.addEventListener('click', () => {
          element.textContent = alt;
          tooltip.style.display = 'none';

          // Recalculate metrics
          const newText = renderedOutput.textContent;
          const freshMetrics = calculateMetrics(newText);
          renderCharts(freshMetrics);
          outputCharCount.textContent = getCounterText(newText);
          generateSuggestions(newText, freshMetrics.lengths);
        });
        tooltipList.appendChild(option);
      });
    });
  });
}

document.addEventListener('click', () => {
  tooltip.style.display = 'none';
});

// Humanizer Action trigger
humanizeBtn.addEventListener('click', () => {
  const content = aiInput.value;
  if (!content.trim()) return;

  replacementsLog = [];
  const mode = modeSelect.value;
  const intensity = parseInt(intensitySlider.value);

  const humanized = humanizeParagraphs(content, mode, intensity);
  renderedOutput.innerHTML = humanized;
  outputCharCount.textContent = getCounterText(renderedOutput.textContent);

  const scores = calculateMetrics(renderedOutput.textContent);
  renderCharts(scores);
  bindSynonymTooltips();
  generateSuggestions(renderedOutput.textContent, scores.lengths);
});

// AI Tester clichés list
const clichés = [
  "tapestry", "furthermore", "moreover", "testament", "not only",
  "delve", "fostering", "crucial", "essential", "demanding",
  "it is important to note", "multifaceted", "beacon", "in conclusion",
  "unlock", "elevate", "pivotal"
];

scanBtn.addEventListener('click', () => {
  const text = testerInput.value;
  if (!text.trim()) return;

  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let warningsListHTML = "";
  let warningCount = 0;

  const outputSpans = sentences.map((sent, index) => {
    let clean = sent.trim();
    if (!clean) return "";

    let sentScore = 30;
    const len = clean.split(/\s+/).length;
    if (len >= 12 && len <= 18) sentScore += 20;

    let hits = [];
    clichés.forEach(c => {
      const reg = new RegExp(`\\b${c}\\b`, 'gi');
      if (reg.test(clean)) {
        sentScore += 25;
        warningCount++;
        hits.push(c);
        clean = clean.replace(reg, `<strong style="text-decoration: underline; color: #fca5a5;">$&</strong>`);
      }
    });

    if (hits.length > 0) {
      warningsListHTML += `<li>Sentence ${index + 1}: Found AI cliché "${hits.join(', ')}"</li>`;
    }

    let classification = "low-ai";
    let title = "High Entropy Human prose";
    if (sentScore >= 70) {
      classification = "high-ai";
      title = "AI-like patterns detected";
    } else if (sentScore >= 50) {
      classification = "mid-ai";
      title = "Suspicious sentence flow";
    }

    return `<span class="scanner-sentence ${classification}" title="${title}">${clean} </span>`;
  });

  testerHighlightedOutput.innerHTML = outputSpans.join("");

  const scores = calculateMetrics(text);
  testerScoreAi.textContent = `${scores.ai}%`;
  testerScorePerp.textContent = `${scores.perp}%`;
  testerScoreBurst.textContent = `${scores.burst}%`;
  testerWarningsCount.textContent = `${warningCount} warnings`;
  
  testerWarningsList.innerHTML = warningsListHTML || `<li>No major AI-overused clichés found.</li>`;

  if (scores.ai > 60) {
    testerVerdict.textContent = "AI GENERATED";
    testerVerdict.style.color = "var(--color-danger)";
  } else if (scores.ai > 30) {
    testerVerdict.textContent = "MIXED CONTENT";
    testerVerdict.style.color = "var(--color-warning)";
  } else {
    testerVerdict.textContent = "HUMAN WRITTEN";
    testerVerdict.style.color = "var(--color-success)";
  }
});
