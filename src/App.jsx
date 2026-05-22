import { useMemo, useState } from 'react';

const calculators = [
  {
    id: 'required-margin',
    title: 'Required Margin',
    description: 'Estimate the margin needed before opening a trade.',
    formula: '(Entry Price × Lot Size × Contract Size × Margin%) ÷ Account Leverage',
    fields: ['Entry Price', 'Lot Size', 'Contract Size', 'Margin%', 'Account Leverage'],
    calculate: ({ 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Margin%': marginPercent, 'Account Leverage': accountLeverage }) =>
      (entryPrice * lotSize * contractSize * marginPercent / 100) / accountLeverage,
  },
  {
    id: 'commission',
    title: 'Commission',
    description: 'Calculate total round-trip commission for the position.',
    formula: '(Entry Price × Lot Size × Contract Size × Round Trip Commission) ÷ 100000',
    fields: ['Entry Price', 'Lot Size', 'Contract Size', 'Round Trip Commission'],
    calculate: ({ 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Round Trip Commission': roundTripCommission }) =>
      (entryPrice * lotSize * contractSize * roundTripCommission) / 100000,
  },
  {
    id: 'effective-leverage',
    title: 'Effective Leverage',
    description: 'Measure how leverage changes after margin requirement is applied.',
    formula: '(1 ÷ Margin%) × Account Leverage',
    fields: ['Margin%', 'Account Leverage'],
    calculate: ({ 'Margin%': marginPercent, 'Account Leverage': accountLeverage }) => (1 / marginPercent) * accountLeverage,
  },
  {
    id: 'loss-buy',
    title: 'Loss for Buy Trade',
    description: 'See the monetary loss when a buy trade closes below entry.',
    formula: '(Entry Price − Exit Price) × Lot Size × Contract Size',
    fields: ['Entry Price', 'Exit Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Entry Price': entryPrice, 'Exit Price': exitPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (entryPrice - exitPrice) * lotSize * contractSize,
  },
  {
    id: 'loss-sell',
    title: 'Loss for Sell Trade',
    description: 'See the monetary loss when a sell trade closes above entry.',
    formula: '(Exit Price − Entry Price) × Lot Size × Contract Size',
    fields: ['Exit Price', 'Entry Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Exit Price': exitPrice, 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (exitPrice - entryPrice) * lotSize * contractSize,
  },
  {
    id: 'margin-level',
    title: 'Margin Level Percentage',
    description: 'Track how healthy the trading account is relative to used margin.',
    formula: '(Available Equity ÷ Used Margin) × 100',
    fields: ['Available Equity', 'Used Margin'],
    calculate: ({ 'Available Equity': availableEquity, 'Used Margin': usedMargin }) => (availableEquity / usedMargin) * 100,
  },
  {
    id: 'profit-buy',
    title: 'Profit for Buy Trade',
    description: 'Calculate profit when a buy trade exits above entry.',
    formula: '(Exit Price − Entry Price) × Lot Size × Contract Size',
    fields: ['Exit Price', 'Entry Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Exit Price': exitPrice, 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (exitPrice - entryPrice) * lotSize * contractSize,
  },
  {
    id: 'profit-sell',
    title: 'Profit for Sell Trade',
    description: 'Calculate profit when a sell trade exits below entry.',
    formula: '(Entry Price − Exit Price) × Lot Size × Contract Size',
    fields: ['Entry Price', 'Exit Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Entry Price': entryPrice, 'Exit Price': exitPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (entryPrice - exitPrice) * lotSize * contractSize,
  },
  {
    id: 'swaps',
    title: 'Swaps',
    description: 'Estimate overnight carrying cost based on price fluctuation and days held.',
    formula: 'Swap Points × Lot Size × Contract Size × Minimum Price Fluctuation × Number of Days',
    fields: ['Swap Points', 'Lot Size', 'Contract Size', 'Minimum Price Fluctuation', 'Number of Days'],
    calculate: ({ 'Swap Points': swapPoints, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Minimum Price Fluctuation': minimumPriceFluctuation, 'Number of Days': numberOfDays }) =>
      swapPoints * lotSize * contractSize * minimumPriceFluctuation * numberOfDays,
  },
  {
    id: 'value-per-pip',
    title: 'Value Per Pip',
    description: 'Find the pip value for the selected lot size and contract size.',
    formula: 'Decimal Value × Lot Size × Contract Size',
    fields: ['Decimal Value', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Decimal Value': decimalValue, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      decimalValue * lotSize * contractSize,
  },
];

function formatResult(value) {
  if (!Number.isFinite(value)) return '—';

  const absolute = Math.abs(value);
  if (absolute > 0 && absolute < 0.000001) {
    return value.toExponential(6);
  }

  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 6,
  }).format(value);
}

function CalculatorPanel({ calculator }) {
  const [values, setValues] = useState(
    Object.fromEntries(calculator.fields.map((field) => [field, '']))
  );

  const { display, status } = useMemo(() => {
    const hasBlankField = calculator.fields.some((field) => values[field] === '');
    if (hasBlankField) return { display: '—', status: 'Fill all fields to calculate' };

    const numericValues = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, Number(value)])
    );

    const hasInvalidNumber = Object.values(numericValues).some((value) => Number.isNaN(value));
    if (hasInvalidNumber) return { display: '—', status: 'Enter valid numbers' };

    const computed = calculator.calculate(numericValues);
    if (!Number.isFinite(computed)) return { display: '—', status: 'Check your inputs' };

    return { display: formatResult(computed), status: 'Result' };
  }, [calculator, values]);

  const resetFields = () => {
    setValues(Object.fromEntries(calculator.fields.map((field) => [field, ''])));
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{calculator.title}</h2>
        <p>{calculator.description}</p>
      </div>

      <div className="formula-box">
        <span>Formula</span>
        <code>{calculator.formula}</code>
      </div>

      <form className="field-grid" onSubmit={(event) => event.preventDefault()}>
        {calculator.fields.map((field) => (
          <label key={field} className="field">
            <span>{field}</span>
            <input
              type="number"
              step="any"
              placeholder="0"
              value={values[field]}
              onChange={(event) =>
                setValues((previous) => ({
                  ...previous,
                  [field]: event.target.value,
                }))
              }
            />
          </label>
        ))}
      </form>

      <div className="panel-foot">
        <div className="result-box">
          <span>{status}</span>
          <strong>{display}</strong>
        </div>
        <button type="button" className="reset-button" onClick={resetFields}>
          Clear
        </button>
      </div>
    </div>
  );
}

function App() {
  const [selectedId, setSelectedId] = useState(calculators[0].id);
  const selected = calculators.find((item) => item.id === selectedId);

  return (
    <main className="app">
      <header className="app-header">
        <span className="brand">Forex Trading Calculator</span>
        <h1>Run a single calculation, cleanly.</h1>
      </header>

      <div className="selector">
        <label htmlFor="calculator-select">Select calculator</label>
        <select
          id="calculator-select"
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          {calculators.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </div>

      <CalculatorPanel key={selected.id} calculator={selected} />
    </main>
  );
}

export default App;
