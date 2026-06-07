import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ColumnDef {
  name: string;
  type: "number" | "string" | "date" | "boolean";
}

interface ColumnStats {
  column: string;
  type: string;
  count: number;
  missing: number;
  unique: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  topValues?: { value: string; count: number }[];
}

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

function detectColumnType(values: string[]): ColumnDef["type"] {
  const sample = values.filter((v) => v !== "" && v !== "null" && v !== "undefined").slice(0, 100);
  if (sample.length === 0) return "string";

  let numCount = 0;
  let dateCount = 0;
  let boolCount = 0;

  for (const v of sample) {
    if (v === "true" || v === "false" || v === "TRUE" || v === "FALSE") {
      boolCount++;
    } else if (!isNaN(Number(v)) && v !== "") {
      numCount++;
    } else if (!isNaN(Date.parse(v)) && v.length > 4) {
      dateCount++;
    }
  }

  const total = sample.length;
  if (boolCount / total > 0.8) return "boolean";
  if (numCount / total > 0.8) return "number";
  if (dateCount / total > 0.8) return "date";
  return "string";
}

function computeStats(values: string[], type: ColumnDef["type"]): ColumnStats {
  const nonEmpty = values.filter((v) => v !== "" && v !== "null" && v !== "undefined");
  const count = nonEmpty.length;
  const missing = values.length - count;
  const uniqueValues = new Set(nonEmpty);
  const unique = uniqueValues.size;

  const stats: ColumnStats = { column: "", type, count, missing, unique };

  if (type === "number") {
    const nums = nonEmpty.map(Number).filter((n) => !isNaN(n));
    if (nums.length > 0) {
      nums.sort((a, b) => a - b);
      const sum = nums.reduce((a, b) => a + b, 0);
      stats.mean = sum / nums.length;
      stats.median = nums.length % 2 === 0
        ? (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2
        : nums[Math.floor(nums.length / 2)];
      const variance = nums.reduce((acc, n) => acc + (n - stats.mean!) ** 2, 0) / nums.length;
      stats.stdDev = Math.sqrt(variance);
      stats.min = nums[0];
      stats.max = nums[nums.length - 1];
    }
  } else {
    // Top values for categorical
    const freq = new Map<string, number>();
    for (const v of nonEmpty) {
      freq.set(v, (freq.get(v) || 0) + 1);
    }
    const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1]);
    stats.topValues = sorted.slice(0, 10).map(([value, cnt]) => ({ value, count: cnt }));
  }

  return stats;
}

function generateCharts(
  headers: string[],
  columns: ColumnDef[],
  stats: ColumnStats[],
  rows: string[][]
): { title: string; chart_type: string; config: Record<string, unknown> }[] {
  const charts: { title: string; chart_type: string; config: Record<string, unknown> }[] = [];
  const numericCols = columns.filter((c) => c.type === "number");
  const stringCols = columns.filter((c) => c.type === "string");

  // Bar charts for top values of categorical columns
  for (const col of stringCols.slice(0, 3)) {
    const colIdx = headers.indexOf(col.name);
    if (colIdx < 0) continue;
    const colStats = stats.find((s) => s.column === col.name);
    if (!colStats?.topValues || colStats.topValues.length < 2) continue;

    const data = colStats.topValues.map((tv) => ({
      name: tv.value.length > 30 ? tv.value.slice(0, 27) + "..." : tv.value,
      value: tv.count,
    }));

    charts.push({
      title: `Distribution of ${col.name}`,
      chart_type: "bar",
      config: { xKey: "name", yKey: "value", data, colors: ["#2563eb"] },
    });

    if (colStats.topValues.length >= 4 && colStats.topValues.length <= 10) {
      charts.push({
        title: `${col.name} Breakdown`,
        chart_type: "pie",
        config: {
          nameKey: "name",
          valueKey: "value",
          data,
          colors: ["#2563eb", "#0891b2", "#059669", "#d97706", "#dc2626", "#7c3aed", "#db2777", "#4f46e5", "#0d9488", "#ca8a04"],
        },
      });
    }
  }

  // Histograms for numeric columns
  for (const col of numericCols.slice(0, 3)) {
    const colIdx = headers.indexOf(col.name);
    if (colIdx < 0) continue;
    const colStats = stats.find((s) => s.column === col.name);
    if (!colStats || colStats.min === undefined || colStats.max === undefined) continue;

    const range = colStats.max - colStats.min;
    if (range === 0) continue;

    const binCount = Math.min(20, Math.max(5, Math.ceil(Math.sqrt(colStats.count))));
    const binWidth = range / binCount;
    const bins: { name: string; value: number }[] = [];

    for (let i = 0; i < binCount; i++) {
      const binStart = colStats.min + i * binWidth;
      const binEnd = binStart + binWidth;
      const label = `${binStart.toFixed(1)}`;
      const count = rows.filter((r) => {
        const v = Number(r[colIdx]);
        return !isNaN(v) && v >= binStart && (i === binCount - 1 ? v <= binEnd : v < binEnd);
      }).length;
      bins.push({ name: label, value: count });
    }

    charts.push({
      title: `Histogram: ${col.name}`,
      chart_type: "bar",
      config: { xKey: "name", yKey: "value", data: bins, colors: ["#0891b2"] },
    });
  }

  // Scatter plots for pairs of numeric columns
  if (numericCols.length >= 2) {
    const xCol = numericCols[0];
    const yCol = numericCols[1];
    const xIdx = headers.indexOf(xCol.name);
    const yIdx = headers.indexOf(yCol.name);
    if (xIdx >= 0 && yIdx >= 0) {
      const data = rows.slice(0, 200).map((r) => ({
        x: Number(r[xIdx]) || 0,
        y: Number(r[yIdx]) || 0,
      })).filter((d) => !isNaN(d.x) && !isNaN(d.y));

      charts.push({
        title: `${xCol.name} vs ${yCol.name}`,
        chart_type: "scatter",
        config: { xKey: "x", yKey: "y", data, colors: ["#059669"] },
      });
    }
  }

  return charts;
}

function generateInsights(
  columns: ColumnDef[],
  stats: ColumnStats[],
  rows: string[][]
): { title: string; description: string; severity: string; category: string; confidence: number }[] {
  const insights: { title: string; description: string; severity: string; category: string; confidence: number }[] = [];

  for (const stat of stats) {
    // Missing data insight
    const missingPct = (stat.missing / (stat.count + stat.missing)) * 100;
    if (missingPct > 20) {
      insights.push({
        title: `High Missing Data in ${stat.column}`,
        description: `${stat.column} has ${missingPct.toFixed(1)}% missing values (${stat.missing} out of ${stat.count + stat.missing}). Consider imputation or excluding this column from analysis.`,
        severity: missingPct > 50 ? "critical" : "warning",
        category: "anomaly",
        confidence: 0.95,
      });
    }

    if (stat.type === "number") {
      // Skewness indicator
      if (stat.mean !== undefined && stat.median !== undefined) {
        const skewRatio = stat.mean > 0 ? (stat.mean - stat.median) / stat.mean : 0;
        if (Math.abs(skewRatio) > 0.3) {
          insights.push({
            title: `Skewed Distribution in ${stat.column}`,
            description: `${stat.column} appears ${skewRatio > 0 ? "right" : "left"}-skewed (mean: ${stat.mean?.toFixed(2)}, median: ${stat.median?.toFixed(2)}). Consider log transformation for modeling.`,
            severity: "info",
            category: "pattern",
            confidence: 0.7,
          });
        }
      }

      // Outlier detection
      if (stat.mean !== undefined && stat.stdDev !== undefined && stat.stdDev > 0) {
        const col = columns.find((c) => c.name === stat.column);
        if (col) {
          const outlierThreshold = stat.mean + 3 * stat.stdDev;
          const colIdx = stat.column;
          const nums = rows.map((r) => {
            const idx = Object.keys(rows[0] || {}).length; // approximate
            return Number(r[0]);
          }).filter((n) => !isNaN(n));
          const outlierCount = nums.filter((n) => Math.abs(n - stat.mean!) > 3 * stat.stdDev!).length;
          if (outlierCount > 0) {
            insights.push({
              title: `Outliers Detected in ${stat.column}`,
              description: `Found ${outlierCount} potential outliers in ${stat.column} (beyond 3 standard deviations). Values beyond ${outlierThreshold.toFixed(2)} may need investigation.`,
              severity: "warning",
              category: "anomaly",
              confidence: 0.8,
            });
          }
        }
      }

      // Low variance
      if (stat.stdDev !== undefined && stat.mean !== undefined && stat.mean !== 0) {
        const cv = stat.stdDev / Math.abs(stat.mean);
        if (cv < 0.05) {
          insights.push({
            title: `Low Variance in ${stat.column}`,
            description: `${stat.column} has very low variance (CV: ${(cv * 100).toFixed(2)}%). This column may not contribute useful information for analysis.`,
            severity: "info",
            category: "statistic",
            confidence: 0.85,
          });
        }
      }
    }

    if (stat.type === "string" && stat.unique === stat.count && stat.count > 10) {
      insights.push({
        title: `High Cardinality in ${stat.column}`,
        description: `${stat.column} has ${stat.unique} unique values out of ${stat.count} rows. This appears to be an identifier column and may not be useful for aggregation.`,
        severity: "info",
        category: "recommendation",
        confidence: 0.9,
      });
    }

    if (stat.type === "string" && stat.unique === 1) {
      insights.push({
        title: `Constant Value in ${stat.column}`,
        description: `${stat.column} has only one unique value. This column carries no analytical value and could be excluded.`,
        severity: "info",
        category: "recommendation",
        confidence: 0.95,
      });
    }
  }

  // Row count insight
  if (rows.length < 30) {
    insights.push({
      title: "Small Dataset Size",
      description: `This dataset has only ${rows.length} rows. Statistical conclusions may not be reliable with such a small sample.`,
      severity: "warning",
      category: "statistic",
      confidence: 0.9,
    });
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

    // Fetch dataset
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

    // Parse CSV
    const parsed = parseCSV(dataset.raw_content);
    if (parsed.length < 2) {
      return new Response(
        JSON.stringify({ error: "Dataset has no data rows" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const headers = parsed[0];
    const rows = parsed.slice(1);

    // Detect column types
    const columns: ColumnDef[] = headers.map((h, i) => ({
      name: h,
      type: detectColumnType(rows.map((r) => r[i] || "")),
    }));

    // Compute statistics
    const stats: ColumnStats[] = headers.map((h, i) => {
      const colDef = columns[i];
      const s = computeStats(rows.map((r) => r[i] || ""), colDef.type);
      s.column = h;
      return s;
    });

    // Generate charts
    const chartDefs = generateCharts(headers, columns, stats, rows);

    // Generate insights
    const insightDefs = generateInsights(columns, stats, rows);

    // Update dataset with column info
    await fetch(
      `${supabaseUrl}/rest/v1/datasets?id=eq.${datasetId}`,
      {
        method: "PATCH",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          columns,
          row_count: rows.length,
        }),
      }
    );

    // Insert charts
    for (const chart of chartDefs) {
      await fetch(`${supabaseUrl}/rest/v1/charts`, {
        method: "POST",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          dataset_id: datasetId,
          title: chart.title,
          chart_type: chart.chart_type,
          config: chart.config,
        }),
      });
    }

    // Insert insights
    for (const insight of insightDefs) {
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
        type: "descriptive",
        status: "completed",
        parameters: { auto_generated: true },
        results: { stats, chart_count: chartDefs.length, insight_count: insightDefs.length },
      }),
    });

    return new Response(
      JSON.stringify({
        success: true,
        columns,
        row_count: rows.length,
        stats,
        chart_count: chartDefs.length,
        insight_count: insightDefs.length,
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
