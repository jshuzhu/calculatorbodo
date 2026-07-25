// AeroCalc Javascript Engine

document.addEventListener('DOMContentLoaded', () => {
  // Navigation Tabs
  const btnCalcTab = document.getElementById('btn-calc-tab');
  const btnConvTab = document.getElementById('btn-conv-tab');
  const viewCalculator = document.getElementById('view-calculator');
  const viewConverter = document.getElementById('view-converter');

  // Calculator DOM Elements
  const calcExpression = document.getElementById('calc-expression');
  const calcOutput = document.getElementById('calc-output');
  const toggleScientific = document.getElementById('toggle-scientific');
  const scientificKeys = document.getElementById('scientific-keys');
  const historyList = document.getElementById('history-list');
  const btnClearHistory = document.getElementById('btn-clear-history');

  // Converter DOM Elements
  const converterType = document.getElementById('converter-type');
  const convFromValue = document.getElementById('conv-from-value');
  const convToValue = document.getElementById('conv-to-value');
  const convFromUnit = document.getElementById('conv-from-unit');
  const convToUnit = document.getElementById('conv-to-unit');
  const btnSwapConverter = document.getElementById('btn-swap-converter');

  // State Variables
  let currentInput = '';
  let fullExpression = '';
  let calculatorHistory = JSON.parse(localStorage.getItem('aerocalc_history')) || [];
  let isScientific = false;

  // Unit Converter Data Definitions
  const units = {
    length: {
      m: { name: 'Meter (m)', factor: 1 },
      km: { name: 'Kilometer (km)', factor: 1000 },
      cm: { name: 'Sentimeter (cm)', factor: 0.01 },
      mm: { name: 'Milimeter (mm)', factor: 0.001 },
      mil: { name: 'Mil (mi)', factor: 1609.344 },
      yard: { name: 'Yard (yd)', factor: 0.9144 },
      inci: { name: 'Inci (in)', factor: 0.0254 }
    },
    weight: {
      kg: { name: 'Kilogram (kg)', factor: 1 },
      g: { name: 'Gram (g)', factor: 0.001 },
      mg: { name: 'Miligram (mg)', factor: 0.000001 },
      pon: { name: 'Pon (lb)', factor: 0.45359237 },
      ons: { name: 'Ons (oz)', factor: 0.028349523125 }
    },
    temperature: {
      C: { name: 'Celsius (°C)' },
      F: { name: 'Fahrenheit (°F)' },
      K: { name: 'Kelvin (K)' },
      R: { name: 'Reamur (°R)' }
    }
  };

  /* =========================================================================
     1. NAVIGATION & LAYOUT LOGIC
     ========================================================================= */
  btnCalcTab.addEventListener('click', () => {
    btnCalcTab.classList.add('active');
    btnConvTab.classList.remove('active');
    viewCalculator.classList.add('active');
    viewConverter.classList.remove('active');
  });

  btnConvTab.addEventListener('click', () => {
    btnConvTab.classList.add('active');
    btnCalcTab.classList.remove('active');
    viewConverter.classList.add('active');
    viewCalculator.classList.remove('active');
    initConverterOptions();
  });

  // Scientific Mode Toggle
  toggleScientific.addEventListener('change', (e) => {
    isScientific = e.target.checked;
    if (isScientific) {
      scientificKeys.classList.remove('hidden');
    } else {
      scientificKeys.classList.add('hidden');
    }
  });

  /* =========================================================================
     2. CALCULATION ENGINE
     ========================================================================= */
  const keypad = document.querySelector('.keypad-container');
  keypad.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    
    const value = btn.getAttribute('data-val');
    handleCalculatorInput(value);
  });

  function handleCalculatorInput(value) {
    if (!value) return;

    if (value === 'C') {
      clearCalculator();
    } else if (value === 'backspace') {
      backspaceCalculator();
    } else if (value === '=') {
      evaluateExpression();
    } else {
      appendToExpression(value);
    }
  }

  function clearCalculator() {
    currentInput = '';
    fullExpression = '';
    calcExpression.textContent = '';
    calcOutput.textContent = '0';
  }

  function backspaceCalculator() {
    if (currentInput.length > 0) {
      currentInput = currentInput.slice(0, -1);
      calcOutput.textContent = currentInput || '0';
    }
  }

  function appendToExpression(val) {
    // Prevent multiple decimals in a single number
    if (val === '.' && currentInput.includes('.')) return;

    // Handle operator or numbers
    const isOperator = ['+', '-', '*', '/', '%', '^'].includes(val);
    const isScientificFunc = ['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', '!'].includes(val);
    const isConstant = ['pi', 'e'].includes(val);

    if (isScientificFunc) {
      // Auto wrap in standard format e.g. sin(
      fullExpression += val + '(';
      calcExpression.textContent = formatDisplay(fullExpression);
      currentInput = '';
    } else if (isConstant) {
      const displayConst = val === 'pi' ? 'π' : 'e';
      fullExpression += val;
      calcExpression.textContent = formatDisplay(fullExpression);
      currentInput = val;
      calcOutput.textContent = displayConst;
    } else if (isOperator) {
      if (fullExpression === '' && currentInput === '') {
        if (val === '-') {
          currentInput = '-';
          calcOutput.textContent = '-';
          fullExpression = '-';
          return;
        }
        return;
      }
      
      // If last char is operator, replace it
      const lastChar = fullExpression.slice(-1);
      if (['+', '-', '*', '/', '%', '^'].includes(lastChar) && currentInput === '') {
        fullExpression = fullExpression.slice(0, -1) + val;
      } else {
        fullExpression += val;
      }
      calcExpression.textContent = formatDisplay(fullExpression);
      currentInput = '';
    } else {
      // Numerical or period input
      currentInput += val;
      calcOutput.textContent = currentInput;
      fullExpression += val;
      calcExpression.textContent = formatDisplay(fullExpression);
    }
  }

  function formatDisplay(expr) {
    if (!expr) return '';
    return expr
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' ÷ ')
      .replace(/-/g, ' − ')
      .replace(/\+/g, ' + ')
      .replace(/pi/g, 'π')
      .replace(/sin\(/g, 'sin(')
      .replace(/cos\(/g, 'cos(')
      .replace(/tan\(/g, 'tan(')
      .replace(/log\(/g, 'log(')
      .replace(/ln\(/g, 'ln(')
      .replace(/sqrt\(/g, '√(')
      .replace(/\^/g, ' ^ ');
  }

  function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  }

  function evaluateExpression() {
    if (!fullExpression) return;

    let evalString = fullExpression;

    // Balance closing brackets if any
    const openBracketsCount = (evalString.match(/\(/g) || []).length;
    const closeBracketsCount = (evalString.match(/\)/g) || []).length;
    if (openBracketsCount > closeBracketsCount) {
      evalString += ')'.repeat(openBracketsCount - closeBracketsCount);
    }

    try {
      // Step-by-step translation to JS Math object safely
      let parsed = evalString;
      
      // Constants
      parsed = parsed.replace(/pi/g, 'Math.PI');
      parsed = parsed.replace(/e/g, 'Math.E');

      // Scientific Operations
      // Terapkan regex untuk fungsi matematika, misal sin(x) -> Math.sin(x)
      parsed = parsed.replace(/sin\(([^)]+)\)/g, 'Math.sin(($1) * Math.PI / 180)'); // Assume degrees
      parsed = parsed.replace(/cos\(([^)]+)\)/g, 'Math.cos(($1) * Math.PI / 180)'); // Assume degrees
      parsed = parsed.replace(/tan\(([^)]+)\)/g, 'Math.tan(($1) * Math.PI / 180)'); // Assume degrees
      parsed = parsed.replace(/log\(([^)]+)\)/g, 'Math.log10($1)');
      parsed = parsed.replace(/ln\(([^)]+)\)/g, 'Math.log($1)');
      parsed = parsed.replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)');
      
      // Exponentiation ^ -> **
      parsed = parsed.replace(/\^/g, '**');

      // Factorial parsing x!
      parsed = parsed.replace(/(\d+)!/g, (match, num) => {
        return factorial(parseInt(num));
      });

      // Strict validation logic to prevent malicious input execution
      if (/[a-zA-Z]/.test(parsed.replace(/Math\.[a-zA-Z0-9_]+/g, ''))) {
        throw new Error('Ekspresi tidak valid');
      }

      // Safe evaluation using Function
      const finalResult = new Function(`return (${parsed})`)();

      if (isNaN(finalResult) || !isFinite(finalResult)) {
        throw new Error('Bukan angka / Pembagian nol');
      }

      // Round to prevent long floating point representations
      const formattedResult = Number(finalResult.toFixed(10)).toString();

      // Show result
      calcOutput.textContent = formattedResult;
      
      // Save history item
      const displayExpr = formatDisplay(evalString);
      saveHistory(displayExpr, formattedResult);

      fullExpression = formattedResult;
      currentInput = formattedResult;

    } catch (error) {
      calcOutput.textContent = 'Error';
      console.error(error);
    }
  }

  /* =========================================================================
     3. HISTORY LOG LOGIC
     ========================================================================= */
  function saveHistory(expr, result) {
    const newItem = { expr, result };
    calculatorHistory.unshift(newItem);
    
    // Limit to 20 history items
    if (calculatorHistory.length > 20) {
      calculatorHistory.pop();
    }
    
    localStorage.setItem('aerocalc_history', JSON.stringify(calculatorHistory));
    renderHistory();
  }

  function renderHistory() {
    if (calculatorHistory.length === 0) {
      historyList.innerHTML = '<div class="no-history">Belum ada riwayat</div>';
      return;
    }

    historyList.innerHTML = '';
    calculatorHistory.forEach((item, index) => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      historyItem.innerHTML = `
        <div class="history-expr">${item.expr} =</div>
        <div class="history-res">${item.result}</div>
      `;
      historyItem.addEventListener('click', () => {
        // Reuse result or complete formula
        fullExpression = item.result;
        currentInput = item.result;
        calcExpression.textContent = '';
        calcOutput.textContent = item.result;
      });
      historyList.appendChild(historyItem);
    });
  }

  btnClearHistory.addEventListener('click', () => {
    calculatorHistory = [];
    localStorage.removeItem('aerocalc_history');
    renderHistory();
  });

  // Initial History Render
  renderHistory();

  /* =========================================================================
     4. UNIT CONVERTER LOGIC
     ========================================================================= */
  function initConverterOptions() {
    const type = converterType.value;
    const fromSelect = convFromUnit;
    const toSelect = convToUnit;

    fromSelect.innerHTML = '';
    toSelect.innerHTML = '';

    const categoryUnits = units[type];
    Object.keys(categoryUnits).forEach((key) => {
      const optFrom = document.createElement('option');
      optFrom.value = key;
      optFrom.textContent = categoryUnits[key].name;
      fromSelect.appendChild(optFrom);

      const optTo = document.createElement('option');
      optTo.value = key;
      optTo.textContent = categoryUnits[key].name;
      toSelect.appendChild(optTo);
    });

    // Default target selection
    if (toSelect.options.length > 1) {
      toSelect.selectedIndex = 1;
    }

    performConversion();
  }

  function performConversion() {
    const type = converterType.value;
    const fromVal = parseFloat(convFromValue.value);
    
    if (isNaN(fromVal)) {
      convToValue.value = '';
      return;
    }

    const fromUnitKey = convFromUnit.value;
    const toUnitKey = convToUnit.value;

    if (fromUnitKey === toUnitKey) {
      convToValue.value = fromVal;
      return;
    }

    if (type === 'temperature') {
      convToValue.value = convertTemperature(fromVal, fromUnitKey, toUnitKey);
    } else {
      // Standard linear factor conversion
      const fromFactor = units[type][fromUnitKey].factor;
      const toFactor = units[type][toUnitKey].factor;
      const valInBase = fromVal * fromFactor;
      const finalVal = valInBase / toFactor;
      
      // Precision formatting
      convToValue.value = Number(finalVal.toFixed(6)).toString();
    }
  }

  function convertTemperature(value, from, to) {
    // 1. Convert to Celsius
    let celsius = 0;
    if (from === 'C') celsius = value;
    else if (from === 'F') celsius = (value - 32) * 5/9;
    else if (from === 'K') celsius = value - 273.15;
    else if (from === 'R') celsius = value * 5/4;

    // 2. Convert from Celsius to Target
    let target = 0;
    if (to === 'C') target = celsius;
    else if (to === 'F') target = (celsius * 9/5) + 32;
    else if (to === 'K') target = celsius + 273.15;
    else if (to === 'R') target = celsius * 4/5;

    return Number(target.toFixed(4)).toString();
  }

  // Converter Event Listeners
  converterType.addEventListener('change', initConverterOptions);
  convFromValue.addEventListener('input', performConversion);
  convFromUnit.addEventListener('change', performConversion);
  convToUnit.addEventListener('change', performConversion);

  btnSwapConverter.addEventListener('click', () => {
    const tempIndex = convFromUnit.selectedIndex;
    convFromUnit.selectedIndex = convToUnit.selectedIndex;
    convToUnit.selectedIndex = tempIndex;
    
    const tempVal = convFromValue.value;
    convFromValue.value = convToValue.value || '1';
    
    performConversion();
  });

  // Initial call to setup units
  initConverterOptions();

  /* =========================================================================
     5. PHYSICAL KEYBOARD INPUTS
     ========================================================================= */
  document.addEventListener('keydown', (e) => {
    // Focus outside input fields so they don't double trigger
    if (document.activeElement.tagName === 'INPUT' && document.activeElement !== convFromValue) {
      return;
    }

    const key = e.key;

    if (key >= '0' && key <= '9') {
      handleCalculatorInput(key);
    } else if (key === '.') {
      handleCalculatorInput('.');
    } else if (key === '+' || key === '-' || key === '*' || key === '/') {
      handleCalculatorInput(key);
    } else if (key === '%') {
      handleCalculatorInput('%');
    } else if (key === '^') {
      handleCalculatorInput('^');
    } else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      handleCalculatorInput('=');
    } else if (key === 'Backspace') {
      handleCalculatorInput('backspace');
    } else if (key === 'Escape') {
      clearCalculator();
    }
  });
});
