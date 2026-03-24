import { useMemo, useState } from 'react';

const calculators = [
  {
    id: 'required-margin',
    title: 'Required Margin',
    description: 'Estimate the margin needed before opening a trade.',
    formula: '(Entry Price × Lot Size × Contract Size × Margin%) ÷ Account Leverage',
    fields: ['Entry Price', 'Lot Size', 'Contract Size', 'Margin%', 'Account Leverage'],
    calculate: ({ 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Margin%': marginPercent, 'Account Leverage': accountLeverage }) =>
      (entryPrice * lotSize * contractSize * marginPercent/100) / accountLeverage,
    accent: 'gold',
  },
  {
    id: 'commission',
    title: 'Commission',
    description: 'Calculate total round-trip commission for the position.',
    formula: '(Entry Price × Lot Size × Contract Size × Round Trip Commission) ÷ 100000',
    fields: ['Entry Price', 'Lot Size', 'Contract Size', 'Round Trip Commission'],
    calculate: ({ 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Round Trip Commission': roundTripCommission }) =>
      (entryPrice * lotSize * contractSize * roundTripCommission) / 100000,
    accent: 'green',
  },
  {
    id: 'effective-leverage',
    title: 'Effective Leverage',
    description: 'Measure how leverage changes after margin requirement is applied.',
    formula: '(1 ÷ Margin%) × Account Leverage',
    fields: ['Margin%', 'Account Leverage'],
    calculate: ({ 'Margin%': marginPercent, 'Account Leverage': accountLeverage }) => (1 / marginPercent/100) * accountLeverage,
    accent: 'amber',
  },
  {
    id: 'loss-buy',
    title: 'Loss for Buy Trade',
    description: 'See the monetary loss when a buy trade closes below entry.',
    formula: '(Entry Price − Exit Price) × Lot Size × Contract Size',
    fields: ['Entry Price', 'Exit Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Entry Price': entryPrice, 'Exit Price': exitPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (entryPrice - exitPrice) * lotSize * contractSize,
    accent: 'rose',
  },
  {
    id: 'loss-sell',
    title: 'Loss for Sell Trade',
    description: 'See the monetary loss when a sell trade closes above entry.',
    formula: '(Exit Price − Entry Price) × Lot Size × Contract Size',
    fields: ['Exit Price', 'Entry Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Exit Price': exitPrice, 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (exitPrice - entryPrice) * lotSize * contractSize,
    accent: 'orange',
  },
  {
    id: 'margin-level',
    title: 'Margin Level Percentage',
    description: 'Track how healthy the trading account is relative to used margin.',
    formula: '(Available Equity ÷ Used Margin) × 100',
    fields: ['Available Equity', 'Used Margin'],
    calculate: ({ 'Available Equity': availableEquity, 'Used Margin': usedMargin }) => (availableEquity / usedMargin) * 100,
    accent: 'olive',
  },
  {
    id: 'profit-buy',
    title: 'Profit for Buy Trade',
    description: 'Calculate profit when a buy trade exits above entry.',
    formula: '(Exit Price − Entry Price) × Lot Size × Contract Size',
    fields: ['Exit Price', 'Entry Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Exit Price': exitPrice, 'Entry Price': entryPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (exitPrice - entryPrice) * lotSize * contractSize,
    accent: 'lime',
  },
  {
    id: 'profit-sell',
    title: 'Profit for Sell Trade',
    description: 'Calculate profit when a sell trade exits below entry.',
    formula: '(Entry Price − Exit Price) × Lot Size × Contract Size',
    fields: ['Entry Price', 'Exit Price', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Entry Price': entryPrice, 'Exit Price': exitPrice, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      (entryPrice - exitPrice) * lotSize * contractSize,
    accent: 'gold',
  },
  {
    id: 'swaps',
    title: 'Swaps',
    description: 'Estimate overnight carrying cost based on price fluctuation and days held.',
    formula: 'Selling Price × Lot Size × Contract Size × Minimum Price Fluctuation × Number of Days',
    fields: ['Selling Price', 'Lot Size', 'Contract Size', 'Minimum Price Fluctuation', 'Number of Days'],
    calculate: ({ 'Selling Price': sellingPrice, 'Lot Size': lotSize, 'Contract Size': contractSize, 'Minimum Price Fluctuation': minimumPriceFluctuation, 'Number of Days': numberOfDays }) =>
      sellingPrice * lotSize * contractSize * minimumPriceFluctuation * numberOfDays,
    accent: 'bronze',
  },
  {
    id: 'value-per-pip',
    title: 'Value Per Pip',
    description: 'Find the pip value for the selected lot size and contract size.',
    formula: 'Decimal Value × Lot Size × Contract Size',
    fields: ['Decimal Value', 'Lot Size', 'Contract Size'],
    calculate: ({ 'Decimal Value': decimalValue, 'Lot Size': lotSize, 'Contract Size': contractSize }) =>
      decimalValue * lotSize * contractSize,
    accent: 'green',
  },
];

const heroPairs = [
  { pair: 'EUR / USD', spread: '0.1 pips', mood: 'Bullish setup' },
  { pair: 'GBP / JPY', spread: '1.2 pips', mood: 'Momentum watch' },
  { pair: 'USD / JPY', spread: '0.3 pips', mood: 'Risk control' },
];

const quickMetrics = [
  { label: 'Margin planning', value: 'Pre-trade ready' },
  { label: 'Profit & loss', value: 'Instant output' },
  { label: 'Swap tracking', value: 'Overnight aware' },
];

const accentClassMap = {
  gold: 'accent-gold',
  green: 'accent-green',
  amber: 'accent-amber',
  rose: 'accent-rose',
  orange: 'accent-orange',
  olive: 'accent-olive',
  lime: 'accent-lime',
  bronze: 'accent-bronze',
};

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

function InteractiveCalculatorCard({ calculator }) {
  const [values, setValues] = useState(
    Object.fromEntries(calculator.fields.map((field) => [field, '']))
  );

  const result = useMemo(() => {
    const hasBlankField = calculator.fields.some((field) => values[field] === '');
    if (hasBlankField) return 'Fill all fields';

    const numericValues = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, Number(value)])
    );

    const hasInvalidNumber = Object.values(numericValues).some((value) => Number.isNaN(value));
    if (hasInvalidNumber) return 'Enter valid numbers';

    const computed = calculator.calculate(numericValues);
    if (!Number.isFinite(computed)) return 'Check your inputs';

    return formatResult(computed);
  }, [calculator, values]);

  const resetFields = () => {
    setValues(Object.fromEntries(calculator.fields.map((field) => [field, ''])));
  };

  return (
    <div className={`calculator-card ${accentClassMap[calculator.accent]}`}>
      <div className="card-glow" />
      <div className="card-header">
        <span className="card-badge">Formula</span>
        <h2>{calculator.title}</h2>
        <p>{calculator.description}</p>
      </div>

      <div className="formula-box">{calculator.formula}</div>

      <form className="calculator-form" onSubmit={(event) => event.preventDefault()}>
        {calculator.fields.map((field) => (
          <label key={field} className="input-wrap">
            <span>{field}</span>
            <input
              type="number"
              step="any"
              placeholder={field}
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

      <div className="card-footer">
        <div className="result-box">
          <span>Result</span>
          <strong>{result}</strong>
        </div>
        <button type="button" className="reset-button" onClick={resetFields}>
          Clear
        </button>
      </div>
    </div>
  );
}

function App() {
  return (
    <main className="app-shell">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Forex Trading Calculator Suite</span>
          <h1>Plan margin, profit, loss, swaps, commissions, and leverage with a trading-focused dashboard.</h1>
          <p>
            Built for forex traders who need quick answers before and after entering a position.
            Fill in the values, review the result instantly, and move through every calculation in
            one premium interface.
          </p>

          <div className="hero-actions">
            <a href="#calculators" className="primary-button">
              Open calculators
            </a>
            <a href="#market-overview" className="secondary-button">
              View forex overview
            </a>
          </div>

          <div className="hero-benefits">
            <div>
              <strong>10</strong>
              <span>forex calculators</span>
            </div>
            <div>
              <strong>Instant</strong>
              <span>live calculation updates</span>
            </div>
            <div>
              <strong>Clean</strong>
              <span>field-by-field placeholders</span>
            </div>
          </div>
        </div>

        <div className="market-panel" id="market-overview">
          <div className="market-panel-header">
            <div>
              <span className="market-label">Forex desk overview</span>
              <h2>Trade smarter with calculator-first planning.</h2>
            </div>
            <div className="pulse-chip">Live-style UI</div>
          </div>

          <div className="pair-list">
            {heroPairs.map((item) => (
              <div key={item.pair} className="pair-card">
                <div>
                  <strong>{item.pair}</strong>
                  <span>{item.mood}</span>
                </div>
                <b>{item.spread}</b>
              </div>
            ))}
          </div>

          <div className="chart-card">
            <div className="chart-copy">
              <span>Execution flow</span>
              <strong>Check margin before the trade, profit and swaps after the move.</strong>
            </div>
            <div className="candle-chart" aria-hidden="true">
              <span className="candle green tall" />
              <span className="candle gold short" />
              <span className="candle green medium" />
              <span className="candle red tall" />
              <span className="candle gold medium" />
              <span className="candle green tall" />
              <span className="candle red short" />
              <span className="candle green medium" />
            </div>
          </div>

          <div className="metric-grid">
            {quickMetrics.map((metric) => (
              <div key={metric.label} className="metric-card">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="info-strip">
        <div>
          <span>Trading-focused layout</span>
          <p>Hero section now reflects forex workflows instead of generic app stats.</p>
        </div>
        <div>
          <span>Coinexx-inspired palette</span>
          <p>Dark premium background with gold and green accents for a broker-style feel.</p>
        </div>
        <div>
          <span>Instant calculator feedback</span>
          <p>Every input keeps the exact field name as the placeholder and updates results live.</p>
        </div>
      </section>

      <section className="calculator-grid" id="calculators">
        {calculators.map((calculator) => (
          <InteractiveCalculatorCard key={calculator.id} calculator={calculator} />
        ))}
      </section>
    </main>
  );
}

export default App;
