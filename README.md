# OrderProfit

Open index.html in a browser. The app works offline with no installation. It saves the latest valid inputs in browser storage when available. Export CSV saves a snapshot. Reset restores the example.

## Files and naming

- index.html defines the page.
- css/style.css defines the responsive layout.
- js/app.js handles inputs, saved values, results and export.
- js/profit.js calculates the estimate without browser dependencies.
- tests/profit.test.js checks the example and edge cases. Run `node tests/profit.test.js` from the project folder.

Use lowercase filenames and camelCase for JavaScript. Use plural nouns for counts, Rate for percentages from 0 to 100 and descriptive verbs for functions. Input prices are rupees. Calculated amounts are paise until display or export.

## Calculation

The sample uses fictional figures. Choose Order counts for completed orders or Percentages for forecasts. Count mode preserves exact totals and displays rates rounded to two decimals. One unit per order is assumed.

1. Subtract cancellations from orders to get shipped units.
2. Subtract returns to origin (RTO) from shipped units to get deliveries.
3. Subtract customer returns from deliveries to get kept sales.
4. Apply the product loss rate only to customer returns. Assume all RTO stock is reusable.
5. Multiply settlement by kept sales. Deduct the product cost for kept and lost units, packaging and ads for all shipped units, and the return charge for each customer return.

Forecasts round each count at its own step. RTO cost is a subset of packaging and ads. The estimate excludes costs outside the fields provided.
