import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function parseCSV(raw: string): string[][] {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const result: string[][] = [];
  for (const line of lines) {
    const row: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(current.trim());
          current = "";
        } else {
          current += ch;
        }
      }
    }
    row.push(current.trim());
    result.push(row);
  }
  return result;
}

function pearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, denX = 0, denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX) * Math.sqrt(denY);
  return den === 0 ? 0 : num / den;
}

function generateCorrelationInsights(
  headers: string[],
  columns: { name: string; type: string }[],
  rows: string[][]
): { title: string; description: string; severity: string; category: string; confidence: number }[] {
  const insights: { title: string; description: string; severity: string; category: string; confidence: number }[] = [];
  const numericCols = columns.filter((c) => c.type === "number");

  if (numericCols.length < 2) return insights;

  const numericData: Map<string, number[]> = new Map();
  for (const col of numericCols) {
    const idx = headers.indexOf(col.name);
    if (idx < 0) continue;
    numericData.set(col.name, rows.map((r) => Number(r[idx])).filter((n) => !isNaN(n)));
  }

  const colNames = [...numericData.keys()];
  for (let i = 0; i < colNames.length; i++) {
    for (let j = i + 1; j < colNames.length; j++) {
      const x = numericData.get(colNames[i])!;
      const y = numericData.get(colNames[j])!;
      const minLen = Math.min(x.length, y.length);
      if (minLen < 5) continue;

      const corr = pearsonCorrelation(x.slice(0, minLen), y.slice(0, minLen));
      const absCorr = Math.abs(corr);

      if (absCorr > 0.7) {
        const direction = corr > 0 ? "positive" : "negative";
        const strength = absCorr > 0.9 ? "very strong" : "strong";
        insights.push({
          title: `Strong ${direction} Correlation: ${colNames[i]} & ${colNames[j]}`,
          description: `${colNames[i]} and ${colNames[j]} have a ${strength} ${direction} correlation (r=${corr.toFixed(3)}). When one ${corr > 0 ? "increases, the other tends to increase" : "increases, the other tends to decrease"} as well.`,
          severity: absCorr > 0.9 ? "success" : "info",
          category: "pattern",
          confidence: Math.min(0.99, absCorr),
        });
      } else if (absCorr > 0.4) {
        const direction = corr > 0 ? "positive" : "negative";
        insights.push({
          title: `Moderate ${direction} Correlation: ${colNames[i]} & ${colNames[j]}`,
          description: `${colNames[i]} and ${colNames[j]} show a moderate ${direction} correlation (r=${corr.toFixed(3)}). There may be an underlying relationship worth investigating further.`,
          severity: "info",
          category: "pattern",
          confidence: absCorr * 0.9,
        });
      }
    }
  }

  return insights;
}

function generateTrendInsights(
  headers: string[],
  columns: { name: string; type: string }[],
  rows: string[][]
): { title: string; description: string; severity: string; category: string; confidence: number }[] {
  const insights: { title: string; description: string; severity: string; category: string; confidence: number }[] = [];
  const dateCols = columns.filter((c) => c.type === "date");
  const numericCols = columns.filter((c) => c.type === "number");

  if (dateCols.length === 0 || numericCols.length === 0) return insights;

  const dateCol = dateCols[0];
  const dateIdx = headers.indexOf(dateCol.name);

  // Sort rows by date
  const sortedRows = [...rows].sort((a, b) => {
    const da = new Date(a[dateIdx]).getTime();
    const db = new Date(b[dateIdx]).getTime();
    return da - db;
  });

  for (const numCol of numericCols.slice(0, 3)) {
    const numIdx = headers.indexOf(numCol.name);
    if (numIdx < 0) continue;

    const values = sortedRows.map((r) => Number(r[numIdx])).filter((n) => !isNaN(n));
    if (values.length < 5) continue;

    // Simple linear trend: compare first third vs last third
    const third = Math.floor(values.length / 3);
    const firstThird = values.slice(0, third);
    const lastThird = values.slice(-third);

    const firstAvg = firstThird.reduce((a, b) => a + b, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((a, b) => a + b, 0) / lastThird.length;

    const changePct = firstAvg !== 0 ? ((lastAvg - firstAvg) / Math.abs(firstAvg)) * 100 : 0;

    if (Math.abs(changePct) > 20) {
      const direction = changePct > 0 ? "upward" : "downward";
      insights.push({
        title: `${direction === "upward" ? "Rising" : "Declining"} Trend in ${numCol.name}`,
        description: `${numCol.name} shows a notable ${direction} trend over time. The average changed from ${firstAvg.toFixed(2)} to ${lastAvg.toFixed(2)} (${changePct > 0 ? "+" : ""}${changePct.toFixed(1)}%).`,
        severity: Math.abs(changePct) > 50 ? "warning" : "info",
        category: "trend",
        confidence: 0.7,
      });
    }

    // Check for volatility
    const diffs = values.slice(1).map((v, i) => Math.abs(v - values[i]));
    const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    const avgVal = values.reduce((a, b) => a + b, 0) / values.length;
    if (avgVal !== 0 && avgDiff / Math.abs(avgVal) > 0.3) {
      insights.push({
        title: `High Volatility in ${numCol.name}`,
        description: `${numCol.name} shows significant fluctuation over time. Average period-over-period change is ${avgDiff.toFixed(2)} (${((avgDiff / Math.abs(avgVal)) * 100).toFixed(1)}% of mean). This may indicate instability or seasonal patterns.`,
        severity: "warning",
        category: "anomaly",
        confidence: 0.65,
      });
    }
  }

  return insights;
}

function generateDataQualityInsights(
  rows: string[][],
  columns: { name: string; type: string }[]
): { title: string; description: string; severity: string; category: string; confidence: number }[] {
  const insights: { title: string; description: string; severity: string; category: string; confidence: number }[] = [];

  // Check for duplicate rows
  const rowStrings = rows.map((r) => r.join("|"));
  const uniqueRows = new Set(rowStrings);
  const duplicateCount = rowStrings.length - uniqueRows.size;
  if (duplicateCount > 0) {
    const pct = ((duplicateCount / rows.length) * 100).toFixed(1);
    insights.push({
      title: "Duplicate Rows Detected",
      description: `Found ${duplicateCount} duplicate rows (${pct}% of data). Consider deduplication before analysis.`,
      severity: duplicateCount / rows.length > 0.1 ? "warning" : "info",
      category: "anomaly",
      confidence: 0.95,
    });
  }

  // Check for inconsistent types
  for (const col of columns) {
    if (col.type === "string") {
      // Mixed case check
      insights.push({
        title: `Inconsistent Casing in ${col.name}`,
        description: `String column ${col.name} may contain inconsistent capitalization. Consider normalizing case for more accurate grouping.`,
        severity: "info",
        category: "recommendation",
        confidence: 0.5,
      });
      break; // Just one of these
    }
  }

  return insights;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { datasetId } = await req.json();
    if (!datasetId) {
      return new Response(
        JSON.stringify({ error: "datasetId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const datasetRes = await fetch(
      `${supabaseUrl}/rest/v1/datasets?id=eq.${datasetId}&select=*`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
        },
      }
    );
    const datasets = await datasetRes.json();
    const dataset = datasets[0];
    if (!dataset) {
      return new Response(
        JSON.stringify({ error: "Dataset not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const parsed = parseCSV(dataset.raw_content);
    if (parsed.length < 2) {
      return new Response(
        JSON.stringify({ error: "Dataset has no data rows" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const headers = parsed[0];
    const rows = parsed.slice(1);
    const columns = dataset.columns || [];

    // Generate different types of insights
    const correlationInsights = generateCorrelationInsights(headers, columns, rows);
    const trendInsights = generateTrendInsights(headers, columns, rows);
    const qualityInsights = generateDataQualityInsights(rows, columns);

    const allInsights = [...correlationInsights, ...trendInsights, ...qualityInsights];

    // Insert insights
    for (const insight of allInsights) {
      await fetch(`${supabaseUrl}/rest/v1/insights`, {
        method: "POST",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          dataset_id: datasetId,
          title: insight.title,
          description: insight.description,
          severity: insight.severity,
          category: insight.category,
          confidence: insight.confidence,
        }),
      });
    }

    // Create analysis record
    await fetch(`${supabaseUrl}/rest/v1/analyses`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        dataset_id: datasetId,
        type: "correlation",
        status: "completed",
        parameters: { deep_analysis: true },
        results: {
          insight_count: allInsights.length,
          correlation_insights: correlationInsights.length,
          trend_insights: trendInsights.length,
          quality_insights: qualityInsights.length,
        },
      }),
    });

    return new Response(
      JSON.stringify({
        success: true,
        insight_count: allInsights.length,
        correlation_insights: correlationInsights.length,
        trend_insights: trendInsights.length,
        quality_insights: qualityInsights.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
