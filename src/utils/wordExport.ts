import { Document, Packer, Paragraph, Table, TableRow, TableCell, ImageRun, AlignmentType, WidthType, BorderStyle, TextRun, VerticalAlign } from 'docx';
import { saveAs } from 'file-saver';
import html2canvas from 'html2canvas';

const PAGE_MARGIN = 1440;
const CONTENT_WIDTH = 9000;
const FIRST_LINE_INDENT = 420;

const tableStyle = {
  width: {
    size: CONTENT_WIDTH,
    type: WidthType.DXA,
  },
  borders: {
    top: { style: BorderStyle.SINGLE, size: 2, color: "000000" },
    bottom: { style: BorderStyle.SINGLE, size: 2, color: "000000" },
    left: { style: BorderStyle.SINGLE, size: 2, color: "000000" },
    right: { style: BorderStyle.SINGLE, size: 2, color: "000000" },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: "000000" },
    insideVertical: { style: BorderStyle.SINGLE, size: 2, color: "000000" }
  }
};

function createTableCell(text: string, options?: { align?: AlignmentType; bold?: boolean; size?: number; width?: number; leftIndent?: number }) {
  const normalized = text || '';
  const align = options?.align ?? (normalized.includes('\n') || normalized.length > 24 ? AlignmentType.LEFT : AlignmentType.CENTER);
  return new TableCell({
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text: normalized,
            font: "宋体",
            size: options?.size ?? 22,
            bold: options?.bold ?? false
          })
        ],
        alignment: align,
        indent: options?.leftIndent ? { left: options.leftIndent } : undefined,
        spacing: {
          before: 0,
          after: 0,
          line: 300
        }
      })
    ],
    verticalAlign: VerticalAlign.CENTER,
    margins: {
      top: 80,
      bottom: 80,
      left: 120,
      right: 120
    },
    width: options?.width ? {
      size: options.width,
      type: WidthType.DXA
    } : undefined
  });
}

function createLeftParagraph(text: string, bold = false) {
  const trimmed = text.trim();
  const isSectionTitle = /^(\d+、|附：|参考文献$)/.test(trimmed);
  const isTableTitle = /^(表\d+|附表\d+)/.test(trimmed);
  const isNote = /^注：/.test(trimmed) || /^注[:：]/.test(trimmed);
  const hasManualIndent = /^[ 　]+/.test(text);

  return new Paragraph({
    children: [
      new TextRun({
        text,
        font: "宋体",
        size: isSectionTitle ? 28 : isTableTitle ? 24 : 22,
        bold
      })
    ],
    alignment: AlignmentType.LEFT,
    indent: isSectionTitle
      ? undefined
      : isTableTitle || isNote
        ? { left: FIRST_LINE_INDENT }
        : hasManualIndent
          ? undefined
          : { firstLine: FIRST_LINE_INDENT },
    spacing: {
      before: isSectionTitle ? 220 : isTableTitle ? 100 : isNote ? 40 : 60,
      after: isSectionTitle ? 120 : isTableTitle ? 50 : isNote ? 160 : 60,
      line: 360
    }
  });
}

function createCenterParagraph(text: string, bold = false, size = 24) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        font: "宋体",
        size,
        bold
      })
    ],
    alignment: AlignmentType.CENTER,
    spacing: {
      before: size >= 32 ? 240 : 60,
      after: size >= 32 ? 220 : 120,
      line: 320
    }
  });
}

function createWordTable(rows: TableRow[], columnWidths?: number[]) {
  return new Table({
    ...tableStyle,
    columnWidths,
    rows,
    alignment: AlignmentType.CENTER
  });
}

function safeFixed(value: any, digits = 4) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : '';
}

function methodLabel(method: string) {
  if (method === 'exact') return '精确概率法';
  if (method === 'chiSquareCC') return '校正卡方';
  if (method === 'chiSquare') return '普通卡方';
  return method || '';
}

function ciMethodLabel(method: string) {
  if (method === 'binomial') return '二项分布法';
  if (method === 'wilson') return 'Score(Wilson)法';
  if (method === 'modifiedWald') return 'Modified Wald法';
  if (method === 'wald') return 'Wald法';
  return method || '';
}

function makeDoc(children: any[]) {
  return new Document({
    sections: [{
      children,
      properties: {
        page: {
          margin: {
            top: PAGE_MARGIN,
            right: PAGE_MARGIN,
            bottom: PAGE_MARGIN,
            left: PAGE_MARGIN
          }
        }
      }
    }],
    styles: {
      default: {
        document: {
          run: {
            font: "宋体",
            size: 24
          }
        }
      }
    }
  });
}

function createHistogramPng(values: number[], title: string): string | null {
  if (typeof document === 'undefined' || values.length === 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  ctx.font = '22px SimSun';
  ctx.fillText(title, 330, 36);

  const margin = { left: 70, right: 30, top: 60, bottom: 60 };
  const width = canvas.width - margin.left - margin.right;
  const height = canvas.height - margin.top - margin.bottom;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const bins = 10;
  const span = max - min || 1;
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of values) {
    let idx = Math.floor(((v - min) / span) * bins);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  const maxCount = Math.max(...counts, 1);

  ctx.strokeStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, margin.top + height);
  ctx.lineTo(margin.left + width, margin.top + height);
  ctx.stroke();

  const barWidth = width / bins;
  ctx.fillStyle = '#9ec5fe';
  ctx.strokeStyle = '#4a6fa5';
  counts.forEach((count, i) => {
    const h = (count / maxCount) * (height - 10);
    const x = margin.left + i * barWidth + 4;
    const y = margin.top + height - h;
    ctx.fillRect(x, y, barWidth - 8, h);
    ctx.strokeRect(x, y, barWidth - 8, h);
  });

  return canvas.toDataURL('image/png').split(',')[1];
}

function createScatterPng(xVals: number[], yVals: number[], title: string, xLabel: string, yLabel: string): string | null {
  if (typeof document === 'undefined' || xVals.length === 0 || yVals.length === 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 520;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  ctx.font = '22px SimSun';
  ctx.fillText(title, 320, 36);

  const margin = { left: 80, right: 40, top: 60, bottom: 70 };
  const width = canvas.width - margin.left - margin.right;
  const height = canvas.height - margin.top - margin.bottom;
  const minX = Math.min(...xVals);
  const maxX = Math.max(...xVals);
  const minY = Math.min(...yVals);
  const maxY = Math.max(...yVals);
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  ctx.strokeStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, margin.top + height);
  ctx.lineTo(margin.left + width, margin.top + height);
  ctx.stroke();

  ctx.strokeStyle = '#999999';
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top + height);
  ctx.lineTo(margin.left + width, margin.top);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  for (let i = 0; i < xVals.length; i++) {
    const x = margin.left + ((xVals[i] - minX) / spanX) * width;
    const y = margin.top + height - ((yVals[i] - minY) / spanY) * height;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#000000';
  ctx.font = '18px SimSun';
  ctx.fillText(xLabel, margin.left + width / 2 - 60, canvas.height - 20);
  ctx.save();
  ctx.translate(20, margin.top + height / 2 + 40);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png').split(',')[1];
}

function pushPngFigure(sections: any[], pngBase64: string | null, caption: string, width = 420, height = 260) {
  if (pngBase64) {
    sections.push(
      new Paragraph({
        children: [
          new ImageRun({
            data: pngBase64,
            transformation: { width, height }
          })
        ],
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 40 }
      })
    );
  }
  sections.push(createCenterParagraph(caption, false, 22));
}

export async function generateWordReport(data: any, plotElement: HTMLElement | null) {
  const sections = [];
  const rawRows = data.rawRecords || [];
  const controlVals = rawRows.map((r: any) => Number(r.对比试剂结果)).filter((v: number) => Number.isFinite(v));
  const evalVals = rawRows.map((r: any) => Number(r.考核试剂结果)).filter((v: number) => Number.isFinite(v));
  const diffVals = rawRows.map((r: any) => Number(r.差值)).filter((v: number) => Number.isFinite(v));

  sections.push(createCenterParagraph("九章IVD统计程序定量统计方法和结果", true, 36));
  sections.push(createLeftParagraph("1、检测数据"));
  sections.push(createLeftParagraph("　　对照试剂和考核试剂对样本进行配对检测后，将配对检测结果输入附表1，参照体外诊断试剂临床研究技术指导原则（国食药监械[2007]240号），肿瘤标志物类定量检测试剂注册申报资料指导原则，人类免疫缺陷病毒检测试剂临床研究注册技术审查指导原则，病原体特异性M型免疫球蛋白定性检测试剂注册技术审查指导原则等法规性文件，根据附表1的数据，采用九章IVD统计程序对数据进行以下统计分析。"));

  sections.push(createLeftParagraph("2、基础计算"));
  sections.push(createLeftParagraph("　　计算试剂及差值的均值、标准差、最大值、最小值、偏度和峰度，对样本的基本情况进行分析，依据文献[1]，计算结果如下："));
  sections.push(createLeftParagraph("　　表1：基础计算结果"));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("统计指标"), createTableCell("配对差值组"), createTableCell("对照组"), createTableCell("考核组")] }),
      new TableRow({ children: [createTableCell("样本量"), createTableCell(String(data.descriptiveStats.diff?.n || '')), createTableCell(String(data.descriptiveStats.comp?.n || '')), createTableCell(String(data.descriptiveStats.eval?.n || ''))] }),
      new TableRow({ children: [createTableCell("均值"), createTableCell(safeFixed(data.descriptiveStats.diff?.mean, 3)), createTableCell(safeFixed(data.descriptiveStats.comp?.mean, 3)), createTableCell(safeFixed(data.descriptiveStats.eval?.mean, 3))] }),
      new TableRow({ children: [createTableCell("标准差"), createTableCell(safeFixed(data.descriptiveStats.diff?.stdDev, 3)), createTableCell(safeFixed(data.descriptiveStats.comp?.stdDev, 3)), createTableCell(safeFixed(data.descriptiveStats.eval?.stdDev, 3))] }),
      new TableRow({ children: [createTableCell("最大值"), createTableCell(safeFixed(data.descriptiveStats.diff?.max, 3)), createTableCell(safeFixed(data.descriptiveStats.comp?.max, 3)), createTableCell(safeFixed(data.descriptiveStats.eval?.max, 3))] }),
      new TableRow({ children: [createTableCell("最小值"), createTableCell(safeFixed(data.descriptiveStats.diff?.min, 3)), createTableCell(safeFixed(data.descriptiveStats.comp?.min, 3)), createTableCell(safeFixed(data.descriptiveStats.eval?.min, 3))] }),
      new TableRow({ children: [createTableCell("偏度"), createTableCell(safeFixed(data.descriptiveStats.diff?.skewness, 4)), createTableCell(safeFixed(data.descriptiveStats.comp?.skewness, 4)), createTableCell(safeFixed(data.descriptiveStats.eval?.skewness, 4))] }),
      new TableRow({ children: [createTableCell("峰度"), createTableCell(safeFixed(data.descriptiveStats.diff?.kurtosis, 4)), createTableCell(safeFixed(data.descriptiveStats.comp?.kurtosis, 4)), createTableCell(safeFixed(data.descriptiveStats.eval?.kurtosis, 4))] }),
    ], [1700, 2430, 2430, 2430]));
  sections.push(createLeftParagraph("    注：结果和SPSS，MedCalc相同"));

  sections.push(createLeftParagraph("3、数据分布直方图"));
  sections.push(createLeftParagraph("　　将检测数据及差值按十等份划分，作直方图，直观显示样本及差值的分布情况："));
  pushPngFigure(sections, createHistogramPng(controlVals, "对照试剂值分布直方图"), "图1： 对照试剂值分布直方图");
  pushPngFigure(sections, createHistogramPng(evalVals, "考核试剂值分布直方图"), "图2： 考核试剂值分布直方图");
  pushPngFigure(sections, createHistogramPng(diffVals, "检测差值分布直方图"), "图3： 检测差值分布直方图");

  sections.push(createLeftParagraph("4、正态性检验"));
  sections.push(createLeftParagraph("　　依据文献[2，3]采用检验方法进行正态性检验，以进一步选择合适的统计方法，建立假设："));
  sections.push(createLeftParagraph("H0：数据总体服从正态分布，H1：数据总体服不从正态分布，α=0.05"));
  sections.push(createLeftParagraph("计算结果如下："));
  sections.push(createLeftParagraph("　　表2：数据差值正态性检验结果："));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("组别"), createTableCell("偏度G1检验"), createTableCell("峰度G2检验"), createTableCell("综合检验")] }),
      new TableRow({
        children: [
          createTableCell("配对差值组"),
          createTableCell(`Z=${safeFixed(data.normalityTests.diff?.dAgostino?.zSkewness, 4)}，P=${safeFixed(data.normalityTests.diff?.dAgostino?.pSkewness, 4)}`),
          createTableCell(`Z=${safeFixed(data.normalityTests.diff?.dAgostino?.zKurtosis, 4)}，P=${safeFixed(data.normalityTests.diff?.dAgostino?.pKurtosis, 4)}`),
          createTableCell(`D'Agostino: X2=${safeFixed(data.normalityTests.diff?.dAgostino?.statistic, 4)}，P=${safeFixed(data.normalityTests.diff?.dAgostino?.pValue, 4)}\nShapiro-Wilk: W=${safeFixed(data.normalityTests.diff?.shapiroWilk?.statistic, 4)}，P=${safeFixed(data.normalityTests.diff?.shapiroWilk?.pValue, 4)}`)
        ]
      }),
      new TableRow({
        children: [
          createTableCell("对照组"),
          createTableCell(`Z=${safeFixed(data.normalityTests.comp?.dAgostino?.zSkewness, 4)}，P=${safeFixed(data.normalityTests.comp?.dAgostino?.pSkewness, 4)}`),
          createTableCell(`Z=${safeFixed(data.normalityTests.comp?.dAgostino?.zKurtosis, 4)}，P=${safeFixed(data.normalityTests.comp?.dAgostino?.pKurtosis, 4)}`),
          createTableCell(`D'Agostino: X2=${safeFixed(data.normalityTests.comp?.dAgostino?.statistic, 4)}，P=${safeFixed(data.normalityTests.comp?.dAgostino?.pValue, 4)}\nShapiro-Wilk: W=${safeFixed(data.normalityTests.comp?.shapiroWilk?.statistic, 4)}，P=${safeFixed(data.normalityTests.comp?.shapiroWilk?.pValue, 4)}`)
        ]
      }),
      new TableRow({
        children: [
          createTableCell("考核组"),
          createTableCell(`Z=${safeFixed(data.normalityTests.eval?.dAgostino?.zSkewness, 4)}，P=${safeFixed(data.normalityTests.eval?.dAgostino?.pSkewness, 4)}`),
          createTableCell(`Z=${safeFixed(data.normalityTests.eval?.dAgostino?.zKurtosis, 4)}，P=${safeFixed(data.normalityTests.eval?.dAgostino?.pKurtosis, 4)}`),
          createTableCell(`D'Agostino: X2=${safeFixed(data.normalityTests.eval?.dAgostino?.statistic, 4)}，P=${safeFixed(data.normalityTests.eval?.dAgostino?.pValue, 4)}\nShapiro-Wilk: W=${safeFixed(data.normalityTests.eval?.shapiroWilk?.statistic, 4)}，P=${safeFixed(data.normalityTests.eval?.shapiroWilk?.pValue, 4)}`)
        ]
      })
    ], [1500, 1900, 1900, 3700]));
  sections.push(createLeftParagraph("    注：依据不同的方法，结果和SPSS，MedCalc相同"));

  sections.push(createLeftParagraph("5、配对检验"));
  sections.push(createLeftParagraph("　　依据文献[1]采用torrank检验方法进行检验，建立假设："));
  sections.push(createLeftParagraph("H0：两种试剂检验结果相同，H1：两种试剂检验结果不同，α=0.05"));
  sections.push(createLeftParagraph("计算结果如下："));
  sections.push(createLeftParagraph("　　表3：对照试剂和考核试剂配对检验结果"));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("项目"), createTableCell("统计值"), createTableCell("P值"), createTableCell("结果")] }),
      new TableRow({
        children: [
          createTableCell(`自动选择：${data.pairedDecision || ''}`),
          createTableCell(data.pairedDecision === '配对t检验' ? `t=${safeFixed(data.paired.tTest?.t, 4)}，v=${data.paired.tTest?.df ?? ''}` : `T=${safeFixed(data.paired.wilcoxon?.T, 4)}，Z=${safeFixed(data.paired.wilcoxon?.z, 4)}`),
          createTableCell(data.pairedDecision === '配对t检验' ? safeFixed(data.paired.tTest?.pValue, 4) : safeFixed(data.paired.wilcoxon?.pValue, 4)),
          createTableCell(((data.pairedDecision === '配对t检验' ? data.paired.tTest?.pValue : data.paired.wilcoxon?.pValue) ?? 1) < 0.05 ? 'P<0.05，拒绝H0，两种试剂检验结果不同' : 'P≥0.05，接受H0，两种试剂检验结果相同')
        ]
      })
    ], [1800, 2200, 1200, 3800]));
  sections.push(createLeftParagraph("    注：依据不同的方法，结果和SPSS，MedCalc相同"));

  sections.push(createLeftParagraph("6、简单线性回归分析和散点图"));
  sections.push(createLeftParagraph("　　依据文献[1]，以对照试剂为自变量X，考核试剂为应变量Y，计算简单线性回归方程，并计算回归系数b和截距a的标准误和置信区间，并进行检验。计算结果如下："));
  sections.push(createLeftParagraph("　　表4  数据直线回归分析结果"));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("参数"), createTableCell("估计值"), createTableCell("标准误"), createTableCell("95%可信区间/P值")] }),
      new TableRow({ children: [createTableCell("截距a"), createTableCell(safeFixed(data.regression?.intercept, 4)), createTableCell(safeFixed(data.regression?.seIntercept, 4)), createTableCell(`${safeFixed(data.regression?.interceptCI?.lower, 4)}~${safeFixed(data.regression?.interceptCI?.upper, 4)}\nP=${safeFixed(data.regression?.pIntercept, 4)}`)] }),
      new TableRow({ children: [createTableCell("回归系数b"), createTableCell(safeFixed(data.regression?.slope, 4)), createTableCell(safeFixed(data.regression?.seSlope, 4)), createTableCell(`${safeFixed(data.regression?.slopeCI?.lower, 4)}~${safeFixed(data.regression?.slopeCI?.upper, 4)}\nP=${safeFixed(data.regression?.pSlope, 4)}`)] }),
      new TableRow({ children: [createTableCell("决定系数R²"), createTableCell(safeFixed(data.regression?.rSquared, 4)), createTableCell(""), createTableCell(`回归方程：Y=${safeFixed(data.regression?.slope, 4)}X+${safeFixed(data.regression?.intercept, 4)}`)] })
    ], [1600, 1700, 1700, 4000]));
  sections.push(createLeftParagraph("    注：结果和SPSS，MedCalc等相同"));
  sections.push(createLeftParagraph("　　以对照试剂为自变量（X），考核试剂为应变量（Y），作散点图如下："));
  pushPngFigure(sections, createScatterPng(controlVals, evalVals, "两种试剂配对检测散点图", "对照试剂(X)", "考核试剂(Y)"), "图4 两种试剂配对检测散点图");

  sections.push(createLeftParagraph("7、相关分析"));
  sections.push(createLeftParagraph("　　依据文献[1]，采用Rorrank方法进行分析，计算相关系数并进行t检验，计算结果如下："));
  sections.push(createLeftParagraph("    表5  数据相关分析结果"));
  sections.push(new Table({
    ...tableStyle,
    rows: [
      new TableRow({ children: [createTableCell("相关系数"), createTableCell("值"), createTableCell("P值"), createTableCell("")] }),
      new TableRow({ children: [createTableCell("Pearson相关系数"), createTableCell(safeFixed(data.correlations?.pearson, 4)), createTableCell(safeFixed(data.correlations?.pearsonP, 4)), createTableCell("")] }),
      new TableRow({ children: [createTableCell("Spearman等级相关系数"), createTableCell(safeFixed(data.correlations?.spearman, 4)), createTableCell(safeFixed(data.correlations?.spearmanP, 4)), createTableCell("")] })
    ]
  }));
  sections.push(createLeftParagraph("    注：结果和SPSS，MedCalc相同"));

  sections.push(createLeftParagraph("8、Bland-Altam分析"));
  sections.push(createLeftParagraph("依据文献[4]，以对照试剂和考核试剂配对检测均值为横度坐标，检测差值为纵坐标，进行分析和作图，结果如下："));
  sections.push(createLeftParagraph("表6  Bland-Altam分析基本数据"));
  sections.push(new Table({
    ...tableStyle,
    rows: [
      new TableRow({ children: [createTableCell("项目"), createTableCell("值"), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("差值均值"), createTableCell(safeFixed(data.blandAltman?.meanDiff, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("差值标准差"), createTableCell(safeFixed(data.blandAltman?.sdDiff, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("95%一致性下限"), createTableCell(safeFixed(data.blandAltman?.limits?.lower, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("95%一致性上限"), createTableCell(safeFixed(data.blandAltman?.limits?.upper, 4)), createTableCell(""), createTableCell("")] })
    ]
  }));

  if (plotElement) {
    try {
      const canvas = await html2canvas(plotElement, { scale: 2, useCORS: true, logging: false });
      pushPngFigure(sections, canvas.toDataURL('image/png').split(',')[1], "图 5两种试剂配对检测Bland-Altam图", 420, 320);
    } catch (error) {
      console.error('Error capturing plot:', error);
      pushPngFigure(sections, null, "图 5两种试剂配对检测Bland-Altam图");
    }
  } else {
    pushPngFigure(sections, null, "图 5两种试剂配对检测Bland-Altam图");
  }

  sections.push(createLeftParagraph("附：九章IVD统计程序统计学方法说明"));
  sections.push(createLeftParagraph("　　计算方法均来源于经典的文献或统计学软件，结果和SPSS，SAS、MedCalc等软件相同，主要计算方法如下："));
  sections.push(createLeftParagraph("a）基础计算"));
  sections.push(createLeftParagraph("依据文献[1]和EXCEL，对于数量为n，值为Xi一组数据，计算均值、标准差、偏度和峰度。"));
  sections.push(createLeftParagraph("b) 直方图"));
  sections.push(createLeftParagraph("    划分等份相同的情况下，频数和分布图与EXCEL，SPSS一致。"));
  sections.push(createLeftParagraph("c) 正态分布"));
  sections.push(createLeftParagraph("　　依据文献[3]，采用D'Agostino和Shapiro-Wilk方法进行正态性检验。"));
  sections.push(createLeftParagraph("d) 配对检验"));
  sections.push(createLeftParagraph("    差值服从正态分布时采用配对t检验，否则采用配对秩和检验。"));
  sections.push(createLeftParagraph("e) 简单线性回归分析和散点图"));
  sections.push(createLeftParagraph("　　依据文献[1]，以对照试剂为X，考核试剂为Y，线性方程为：Y=a+bX。"));
  sections.push(createLeftParagraph("f) 相关分析"));
  sections.push(createLeftParagraph("　　依据文献[1]，计算Pearson简单相关系数和Spearman秩相关系数。"));
  sections.push(createLeftParagraph("g) Bland-Altam分析"));
  sections.push(createLeftParagraph("　　依据文献[4]，以两试剂均值为横度坐标，差值为纵坐标，差值的均值d±1.96SD作为一致性界限作图。"));

  sections.push(createLeftParagraph("附表1  对照试剂和考核试剂检测原始数数据、差值及备注"));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("序号"), createTableCell("对照试剂"), createTableCell("考核试剂"), createTableCell("差值及备注")] }),
      ...rawRows.map((r: any) => new TableRow({
        children: [
          createTableCell(String(r.序号 ?? '')),
          createTableCell(String(r.对比试剂结果 ?? '')),
          createTableCell(String(r.考核试剂结果 ?? '')),
          createTableCell(`${safeFixed(r.差值, 3)}${r.备注 ? `；${r.备注}` : ''}`)
        ]
      }))
    ], [1100, 1600, 1600, 4700]));

  sections.push(createLeftParagraph("参考文献"));
  sections.push(createLeftParagraph("1、 颜红主编. 医学统计学(第2版)，人民卫生出版社.2010"));
  sections.push(createLeftParagraph("2、 Sheskin DJ. Handbook of parametric and nonparametric statistical procedures. 3rd ed. 2004. Boca Raton: Chapman & Hall /CRC."));
  sections.push(createLeftParagraph("3、 Royston, P.. Remark AS R94:A Remark on Algorithm AS181:The W-test for Normality. Journal of the Royal Statistical Society, 1995. 44(4): 547-551."));
  sections.push(createLeftParagraph("4、 陈卉. Bland-Altman分析在临床测量方法一致性评价中的应用. 中国卫生统计. 2007. 24(3):308-309"));

  try {
    const blob = await Packer.toBlob(makeDoc(sections));
    saveAs(blob, "九章IVD统计程序定量统计方法和结果.docx");
  } catch (error) {
    console.error('Error generating Word document:', error);
  }
}

export async function generateQualitativeWordReport(data: any) {
  const sections = [];
  const t = data.contingencyTable;

  sections.push(createCenterParagraph("九章IVD统计程序定性统计方法和结果", true, 36));
  sections.push(createLeftParagraph("1、 检测数据"));
  sections.push(createLeftParagraph("对照试剂和临床考核试剂对样本进行配对检测后，将配对检测结果输入表1："));
  sections.push(createLeftParagraph("表1：对照试剂和临床考核试剂配对检测结果"));
  sections.push(new Table({
    ...tableStyle,
    rows: [
      new TableRow({ children: [createTableCell(""), createTableCell(""), createTableCell("对照试剂"), createTableCell("合计")] }),
      new TableRow({ children: [createTableCell(""), createTableCell(""), createTableCell("阳性(+)"), createTableCell("阴性(-)")] }),
      new TableRow({ children: [createTableCell("考核试剂"), createTableCell("阳性(+)"), createTableCell(`A\n${t.truePositive}`), createTableCell(`B\n${t.falsePositive}`)] }),
      new TableRow({ children: [createTableCell(""), createTableCell("阴性(-)"), createTableCell(`C\n${t.falseNegative}`), createTableCell(`D\n${t.trueNegative}`)] }),
      new TableRow({ children: [createTableCell("合 计"), createTableCell(""), createTableCell(`A+C\n${t.truePositive + t.falseNegative}`), createTableCell(`B+D\n${t.falsePositive + t.trueNegative}`)] })
    ]
  }));
  sections.push(createLeftParagraph("注：A、B、C、D分别表示配对检测的四种结果"));
  sections.push(createLeftParagraph("　　参照体外诊断试剂临床研究技术指导原则（国食药监械[2007]240号），人类免疫缺陷病毒检测试剂临床研究注册技术审查指导原则，病原体特异性M型免疫球蛋白定性检测试剂注册技术审查指导原则，流行性感冒病毒检测试剂注册申报资料指导原则等法规性文件，根据表1的数据，采用九章IVD统计程序对数据进行以下统计分析。"));

  sections.push(createLeftParagraph("2、 基础计算"));
  sections.push(createLeftParagraph("根据文献[1]，基础计算结果如下："));
  sections.push(createLeftParagraph("表2：检测数据基础统计结果"));
  sections.push(createWordTable([
      new TableRow({ children: [createTableCell("指标"), createTableCell("数值比"), createTableCell("百分率"), createTableCell("95%可信区间")] }),
      new TableRow({ children: [createTableCell("阳性符合率"), createTableCell(`${data.metrics.sensitivity?.numerator || ''}/${data.metrics.sensitivity?.denominator || ''}`), createTableCell(`${safeFixed(data.metrics.sensitivity?.percent, 2)}%`), createTableCell(`${safeFixed((data.metrics.sensitivity?.ciLower || 0) * 100, 2)}%~${safeFixed((data.metrics.sensitivity?.ciUpper || 0) * 100, 2)}%`)] }),
      new TableRow({ children: [createTableCell("阴性符合率"), createTableCell(`${data.metrics.specificity?.numerator || ''}/${data.metrics.specificity?.denominator || ''}`), createTableCell(`${safeFixed(data.metrics.specificity?.percent, 2)}%`), createTableCell(`${safeFixed((data.metrics.specificity?.ciLower || 0) * 100, 2)}%~${safeFixed((data.metrics.specificity?.ciUpper || 0) * 100, 2)}%`)] }),
      new TableRow({ children: [createTableCell("阳性预期值"), createTableCell(`${data.metrics.ppv?.numerator || ''}/${data.metrics.ppv?.denominator || ''}`), createTableCell(`${safeFixed(data.metrics.ppv?.percent, 2)}%`), createTableCell(`${safeFixed((data.metrics.ppv?.ciLower || 0) * 100, 2)}%~${safeFixed((data.metrics.ppv?.ciUpper || 0) * 100, 2)}%`)] }),
      new TableRow({ children: [createTableCell("阴性预期值"), createTableCell(`${data.metrics.npv?.numerator || ''}/${data.metrics.npv?.denominator || ''}`), createTableCell(`${safeFixed(data.metrics.npv?.percent, 2)}%`), createTableCell(`${safeFixed((data.metrics.npv?.ciLower || 0) * 100, 2)}%~${safeFixed((data.metrics.npv?.ciUpper || 0) * 100, 2)}%`)] }),
      new TableRow({ children: [createTableCell("总符合率"), createTableCell(`${data.metrics.accuracy?.numerator || ''}/${data.metrics.accuracy?.denominator || ''}`), createTableCell(`${safeFixed(data.metrics.accuracy?.percent, 2)}%`), createTableCell(`${safeFixed((data.metrics.accuracy?.ciLower || 0) * 100, 2)}%~${safeFixed((data.metrics.accuracy?.ciUpper || 0) * 100, 2)}%`)] })
    ], [1700, 1800, 1500, 4000]));
  sections.push(createLeftParagraph(`    注：结果和MedCalc相同，95%可信限计算方法：${ciMethodLabel(data.metrics?.ciMethod || '')}`));

  sections.push(createLeftParagraph("3、 卡方检验（McNemar检验）"));
  sections.push(createLeftParagraph("根据文献[1，2]采用配对卡方检验，建立检验假设："));
  sections.push(createLeftParagraph("H0：两种试剂总体检验符合率相同，H1：两种试剂总体检验符合率不同，α=0.05"));
  sections.push(createLeftParagraph("计算结果如下："));
  sections.push(createLeftParagraph("表3  卡方检验（McNemar检验）统计结果"));
  sections.push(new Table({
    ...tableStyle,
    rows: [
      new TableRow({ children: [createTableCell("项目"), createTableCell("统计值"), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("检验方法"), createTableCell(methodLabel(data.mcNemar?.method || '')), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("卡方值"), createTableCell(data.mcNemar?.chiSquare === undefined ? "无" : safeFixed(data.mcNemar?.chiSquare, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("概率值P"), createTableCell(safeFixed(data.mcNemar?.pValue, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("检验结果"), createTableCell((data.mcNemar?.pValue ?? 1) < 0.05 ? "P<0.05，拒绝H0，两种试剂总体检验符合率不同" : "P≥0.05，接受H0，两种试剂总体检验符合率相同"), createTableCell(""), createTableCell("")] })
    ]
  }));
  sections.push(createLeftParagraph("     注：依据不同的检验方法，结果和SPSS、SAS等相同"));

  sections.push(createLeftParagraph("4、 Kappa一致性检验"));
  sections.push(createLeftParagraph("根据文献[1，3]，计算Kappa值及标准误；对Kappa建立检验检验假设："));
  sections.push(createLeftParagraph("H0：K=0，Kappa值来自0的总体，H1：K>0，Kappa值来自非0的总体，α=0.05"));
  sections.push(createLeftParagraph("计算结果如下："));
  sections.push(createLeftParagraph("表4  Kappa一致性检验统计结果"));
  sections.push(new Table({
    ...tableStyle,
    rows: [
      new TableRow({ children: [createTableCell("项目"), createTableCell("统计值"), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("Kappa值"), createTableCell(`${safeFixed(data.kappaResult?.kappa, 4)}，${data.kappaResult?.interpretation || ''}`), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("标准误Se(K)"), createTableCell(safeFixed(data.kappaResult?.seK, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("95%可信区间"), createTableCell(`${safeFixed(data.kappaResult?.ciLower, 4)}~${safeFixed(data.kappaResult?.ciUpper, 4)}`), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("标准误Se0(K)"), createTableCell(safeFixed(data.kappaResult?.se0K, 4)), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("检验值Z"), createTableCell(`${safeFixed(data.kappaResult?.z, 4)}，概率值P=${safeFixed(data.kappaResult?.pValue, 4)}`), createTableCell(""), createTableCell("")] }),
      new TableRow({ children: [createTableCell("检验结果"), createTableCell((data.kappaResult?.pValue ?? 1) < 0.05 ? "P<0.05，拒绝H0，Kappa值来自非0的总体" : "P≥0.05，接受H0，Kappa值可能来自为0的总体"), createTableCell(""), createTableCell("")] })
    ]
  }));
  sections.push(createLeftParagraph("    注：结果和SAS，MedCalc相同"));

  sections.push(createLeftParagraph("附：九章IVD统计程序统计学方法说明"));
  sections.push(createLeftParagraph("　　计算方法均来源于经典的文献或统计学软件，结果和SPSS，SAS、MedCalc等软件相同，主要计算方法如下："));
  sections.push(createLeftParagraph("a) 基础计算："));
  sections.push(createLeftParagraph("阳性符合率=A/(A+C)×100%；阴性符合率=D/(B+D)×100%；阳性预期值=A/(A+B)×100%；阴性预期值=D/(C+D)×100%；总符合率=(A+D)/(A+B+C+D)×100%。"));
  sections.push(createLeftParagraph(`率的95%可信区间当前采用${ciMethodLabel(data.metrics?.ciMethod || '')}计算。`));
  sections.push(createLeftParagraph("b) 卡方检验"));
  sections.push(createLeftParagraph("依据参考文献[1,2]，支持精确概率法、普通卡方检验和校正卡方检验。"));
  sections.push(createLeftParagraph("c) Kappa一致性检验（结果同SAS，MedCalc等程序）"));
  sections.push(createLeftParagraph("   对于2×2列联表计算Kappa值、标准误、95%可信区间以及Kappa非0检验。"));
  sections.push(createLeftParagraph("参考文献"));
  sections.push(createLeftParagraph("1、 颜红主编. 医学统计学(第2版)，人民卫生出版社. 2010"));
  sections.push(createLeftParagraph("2、 刘一斑秀，刘钧. 配对四格表资料差别检验的精确概率方法，南京大学学报. 1998, 34(5):627-631"));
  sections.push(createLeftParagraph("3、 Joseph L. Fleiss. Statistical Methods For Rates And Proportions - 3Ed, 2003，598-607"));

  try {
    const blob = await Packer.toBlob(makeDoc(sections));
    saveAs(blob, "九章IVD统计程序定性统计方法和结果.docx");
  } catch (error) {
    console.error('Error generating Word document:', error);
  }
}

export async function generateSemiQuantitativeWordReport(data: any) {
  const sections = [];
  sections.push(createCenterParagraph("九章IVD统计程序半定量统计方法和结果", true, 36));
  sections.push(createLeftParagraph("1、检测数据"));
  sections.push(createLeftParagraph("对照试剂和考核试剂对样本进行配对检测后，将等级结果输入表1。依据配对等级资料统计方法，对检测结果进行区间符合率、秩和检验及Kappa一致性分析。"));
  sections.push(createLeftParagraph("表1：对照试剂和考核试剂等级配对结果"));

  const k = Number(data.k || data.contingency?.k || 0);
  const matrix: number[][] = data.contingency?.matrix || [];
  const rowTotals: number[] = data.contingency?.rowTotals || [];
  const colTotals: number[] = data.contingency?.colTotals || [];
  const total: number = data.contingency?.total || 0;

  const headerRow = new TableRow({
    children: [
      createTableCell(""),
      createTableCell(""),
      ...Array.from({ length: k }, (_, i) => createTableCell(`区间${i + 1}`)),
      createTableCell("合计")
    ]
  });

  const rows: TableRow[] = [headerRow];
  for (let r = 0; r < k; r++) {
    rows.push(
      new TableRow({
        children: [
          r === 0 ? createTableCell("考核试剂") : createTableCell(""),
          createTableCell(`区间${r + 1}`),
          ...Array.from({ length: k }, (_, c) => createTableCell(String(matrix?.[r]?.[c] ?? ''))),
          createTableCell(String(rowTotals?.[r] ?? ''))
        ]
      })
    );
  }
  rows.push(
    new TableRow({
      children: [
        createTableCell("合计"),
        createTableCell(""),
        ...Array.from({ length: k }, (_, c) => createTableCell(String(colTotals?.[c] ?? ''))),
        createTableCell(String(total))
      ]
    })
  );

  sections.push(createWordTable(rows));
  sections.push(createLeftParagraph("注：区间1~区间k分别表示预先设定的半定量等级区间。"));

  sections.push(createLeftParagraph("2、基础数据统计"));
  sections.push(createLeftParagraph("依据各等级区间配对结果，计算区间符合数比、区间符合率、区间预期数比、区间预期率和总符合率，结果如下："));
  sections.push(createLeftParagraph("表2：半定量检测基础统计结果"));

  const basicRows: any[] = data.basicStats?.rows || [];
  const overall: any = data.basicStats?.overall || null;

  sections.push(
    createWordTable([
        new TableRow({
          children: [
            createTableCell("区间编号"),
            createTableCell("区间符合数比"),
            createTableCell("区间符合率(95%CI)"),
            createTableCell("区间预期数比")
          ]
        }),
        ...basicRows.map((r) =>
          new TableRow({
            children: [
              createTableCell(`区间${r.index}`),
              createTableCell(`${r.agreement.numerator}/${r.agreement.denominator}`),
              createTableCell(`${safeFixed(r.agreement.percent, 2)}% (${safeFixed(Number(r.agreement.ciLower) * 100, 2)}%~${safeFixed(Number(r.agreement.ciUpper) * 100, 2)}%)`),
              createTableCell(`${r.expected.numerator}/${r.expected.denominator}`)
            ]
          })
        ),
        overall
          ? new TableRow({
              children: [
                createTableCell("总符合率"),
                createTableCell(`${overall.numerator}/${overall.denominator}`),
                createTableCell(`${safeFixed(overall.percent, 2)}% (${safeFixed(Number(overall.ciLower) * 100, 2)}%~${safeFixed(Number(overall.ciUpper) * 100, 2)}%)`),
                createTableCell("")
              ]
            })
          : new TableRow({ children: [createTableCell("总符合率"), createTableCell(""), createTableCell(""), createTableCell("")] })
      ], [1500, 1700, 3200, 2600])
  );
  sections.push(createLeftParagraph(`注：95%可信限计算方法：${ciMethodLabel(data.ciMethod || data.basicStats?.ciMethod || '')}`));

  sections.push(createLeftParagraph("3、秩和检验"));
  sections.push(createLeftParagraph("根据等级资料特点，采用秩和检验进行分析。建立假设：H0：两种试剂总体检测符合率相同；H1：两种试剂总体检测符合率不同，α=0.05。"));
  sections.push(createLeftParagraph("表3：半定量资料秩和检验结果"));

  const rankTest = data.rankTest;
  if (rankTest?.method === 'paired') {
    sections.push(
      createWordTable([
          new TableRow({
            children: [
              createTableCell("等级差"),
              createTableCell("负秩数"),
              createTableCell("正秩数"),
              createTableCell("合计")
            ]
          }),
          ...(rankTest.groups || []).map((g: any) =>
            new TableRow({
              children: [
                createTableCell(`等级差${g.diffAbs}`),
                createTableCell(String(g.negativeCount)),
                createTableCell(String(g.positiveCount)),
                createTableCell(String(g.totalCount))
              ]
            })
          )
        ], [1500, 1400, 1400, 1400])
    );
    sections.push(
      createLeftParagraph(`检验值Z=${safeFixed(rankTest.z, 4)}；概率值P=${safeFixed(rankTest.pValue, 4)}；${Number(rankTest.pValue) < 0.05 ? 'P<0.05，拒绝H0，两种试剂总体检测符合率不同。' : 'P≥0.05，接受H0，两种试剂总体检测符合率相同。'}`)
    );
  } else if (rankTest?.method === 'unpaired') {
    sections.push(createWordTable([
        new TableRow({ children: [createTableCell("项目"), createTableCell("统计值"), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("样本量"), createTableCell(`考核试剂=${rankTest.n1}，对照试剂=${rankTest.n2}`), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("秩和"), createTableCell(`R1=${safeFixed(rankTest.rankSum1, 4)}，R2=${safeFixed(rankTest.rankSum2, 4)}`), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("检验统计量"), createTableCell(`U=${safeFixed(rankTest.u, 4)}，Z=${safeFixed(rankTest.z, 4)}`), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("概率值P"), createTableCell(safeFixed(rankTest.pValue, 4)), createTableCell(""), createTableCell("")] }),
      ], [1800, 2800, 2200, 2200]));
    sections.push(createLeftParagraph(`${Number(rankTest.pValue) < 0.05 ? 'P<0.05，拒绝H0，两组等级分布不同。' : 'P≥0.05，接受H0，两组等级分布相同。'}`));
  }
  sections.push(createLeftParagraph("注：依据不同的秩和检验方法，结果与常见统计软件口径一致。"));

  sections.push(createLeftParagraph("4、Kappa一致性检验"));
  sections.push(createLeftParagraph("根据等级配对资料计算加权Kappa值及其标准误，并进行Kappa非0检验。"));
  sections.push(createLeftParagraph("表4：半定量资料Kappa一致性检验结果"));

  const kappa = data.kappa;
  if (kappa) {
    sections.push(
      createWordTable([
          new TableRow({ children: [createTableCell("项目"), createTableCell("值"), createTableCell(""), createTableCell("")] }),
          new TableRow({ children: [createTableCell("Kappa值"), createTableCell(safeFixed(kappa.kappa, 4)), createTableCell(""), createTableCell("")] }),
          new TableRow({ children: [createTableCell("标准误Se(K)"), createTableCell(safeFixed(kappa.seK, 4)), createTableCell(""), createTableCell("")] }),
          new TableRow({ children: [createTableCell("95%可信区间"), createTableCell(`${safeFixed(kappa.ciLower, 4)}~${safeFixed(kappa.ciUpper, 4)}`), createTableCell(""), createTableCell("")] }),
          new TableRow({ children: [createTableCell("标准误Se0(K)"), createTableCell(safeFixed(kappa.se0K, 4)), createTableCell(""), createTableCell("")] }),
          new TableRow({ children: [createTableCell("检验值Z"), createTableCell(`${safeFixed(kappa.z, 4)}\nP=${safeFixed(kappa.pValue, 4)}`), createTableCell(""), createTableCell("")] }),
        ], [1800, 2800, 2200, 2200])
    );
  }
  sections.push(createLeftParagraph(`注：当前Kappa权重方法：${data.kappaWeight === 'simple' ? '简单' : data.kappaWeight === 'quadratic' ? '平方加权' : '线性加权'}。`));

  sections.push(createLeftParagraph("附：九章IVD统计程序统计学方法说明"));
  sections.push(createLeftParagraph("　　计算方法均来源于经典的文献或统计学软件，主要计算方法如下："));
  sections.push(createLeftParagraph("a) 基础计算"));
  sections.push(createLeftParagraph("　　按等级区间计算区间符合率、区间预期率和总符合率，并给出95%可信区间。"));
  sections.push(createLeftParagraph("b) 秩和检验"));
  sections.push(createLeftParagraph("　　配对等级资料采用Wilcoxon符号秩检验；单向有序比较采用Wilcoxon秩和检验。"));
  sections.push(createLeftParagraph("c) Kappa一致性检验"));
  sections.push(createLeftParagraph("　　按照简单/线性/平方加权方式计算加权Kappa，并给出标准误、95%可信区间和Kappa非0检验。"));

  if (data.rawRecords?.length) {
    sections.push(createLeftParagraph("附表1  半定量配对检测原始等级结果"));
    sections.push(createWordTable([
        new TableRow({ children: [createTableCell("序号"), createTableCell("对照试剂"), createTableCell("考核试剂"), createTableCell("等级差")] }),
        ...data.rawRecords.map((r: any) => new TableRow({
          children: [
            createTableCell(String(r.序号 ?? '')),
            createTableCell(String(r.对比试剂结果 ?? '')),
            createTableCell(String(r.考核试剂结果 ?? '')),
            createTableCell(String(r.等级差 ?? ''))
          ]
        }))
      ], [1100, 1800, 1800, 4300]));
  }

  try {
    const blob = await Packer.toBlob(makeDoc(sections));
    saveAs(blob, "九章IVD统计程序半定量统计方法和结果.docx");
  } catch (error) {
    console.error('Error generating Word document:', error);
  }
}

export async function generateRocWordReport(data: any, plotElement: HTMLElement | null) {
  const sections = [];
  sections.push(createCenterParagraph("九章IVD统计程序ROC分析方法和结果", true, 36));
  sections.push(createLeftParagraph("1、检测数据"));
  sections.push(createLeftParagraph("将样本属性和检测值输入附表1，其中样本属性1表示阳性样本，0表示阴性样本。依据ROC分析方法，计算AUC面积、最优cutoff并绘制ROC曲线。"));
  sections.push(createLeftParagraph("2、ROC统计结果"));
  sections.push(createLeftParagraph("依据ROC分析方法，建立假设：H0：AUC=0.5，试剂无诊断意义；H1：AUC≠0.5，试剂有诊断意义，α=0.05。计算结果如下："));
  sections.push(createLeftParagraph("表1：ROC统计结果"));

  const summary = data.summary;
  const best = summary?.bestCutoff;

  sections.push(
    createWordTable([
        new TableRow({ children: [createTableCell("项目"), createTableCell("值"), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("样本量"), createTableCell(`阳性样本=${summary?.positiveCount ?? ''}，阴性样本=${summary?.negativeCount ?? ''}`), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("最优cutoff"), createTableCell(best ? `${best.cutoffLabel}（敏感度=${(best.sensitivity * 100).toFixed(2)}%；特异性=${(best.specificity * 100).toFixed(2)}%）` : ""), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("AUC面积"), createTableCell(String(Number(summary?.auc ?? NaN).toFixed(4))), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("标准误SE"), createTableCell(String(Number(summary?.aucSE ?? NaN).toFixed(4))), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("95%CI"), createTableCell(`${Number(summary?.aucCILower ?? NaN).toFixed(4)}~${Number(summary?.aucCIUpper ?? NaN).toFixed(4)}`), createTableCell(""), createTableCell("")] }),
        new TableRow({ children: [createTableCell("Z值"), createTableCell(`${Number(summary?.z ?? NaN).toFixed(4)}\nP=${Number(summary?.pValue ?? NaN).toFixed(4)}`), createTableCell(""), createTableCell("")] }),
      ], [1800, 2800, 2200, 2200])
  );
  sections.push(createLeftParagraph("注：AUC标准误和95%可信区间采用Hanley-McNeil近似方法计算。"));

  sections.push(createLeftParagraph("3、ROC曲线"));

  if (plotElement) {
    try {
      const canvas = await html2canvas(plotElement, {
        scale: 2,
        useCORS: true,
        logging: false
      });
      const plotImage = canvas.toDataURL('image/png').split(',')[1];

      sections.push(
        new Paragraph({
          children: [
            new ImageRun({
              data: plotImage,
              transformation: { width: 420, height: 320 }
            })
          ],
          alignment: AlignmentType.CENTER,
          spacing: { before: 200, after: 200 }
        })
      );
      sections.push(createCenterParagraph("图1 ROC曲线图", false, 22));
    } catch (error) {
      console.error('Error capturing plot:', error);
      sections.push(createCenterParagraph("图1 ROC曲线图", false, 22));
    }
  } else {
    sections.push(createCenterParagraph("图1 ROC曲线图", false, 22));
  }

  sections.push(createLeftParagraph("4、阈值分析结果"));
  sections.push(createLeftParagraph("表2：不同cutoff下的灵敏度、特异性和约登指数"));

  const points = data.points || [];
  sections.push(
    createWordTable([
        new TableRow({
          children: [
            createTableCell("临界值"),
            createTableCell("灵敏度"),
            createTableCell("特异性"),
            createTableCell("约登指数")
          ]
        }),
        ...points.map((p: any) =>
          new TableRow({
            children: [
              createTableCell(String(p.cutoffLabel ?? '')),
              createTableCell(`${(Number(p.sensitivity) * 100).toFixed(2)}%`),
              createTableCell(`${(Number(p.specificity) * 100).toFixed(2)}%`),
              createTableCell(String(Number(p.youden).toFixed(4)))
            ]
          })
        )
      ], [1800, 2200, 2200, 1800])
  );
  sections.push(createLeftParagraph(`注：当前阳性判定方向为“检测值${data.direction || '<='}cutoff 判阳性”。`));

  sections.push(createLeftParagraph("附：九章IVD统计程序统计学方法说明"));
  sections.push(createLeftParagraph("a) ROC曲线"));
  sections.push(createLeftParagraph("　　以1-特异性为横坐标，灵敏度为纵坐标绘制ROC曲线。"));
  sections.push(createLeftParagraph("b) 最优cutoff"));
  sections.push(createLeftParagraph("　　按约登指数最大原则选择最优cutoff；若约登指数相同，则依次比较灵敏度、特异性和cutoff。"));
  sections.push(createLeftParagraph("c) AUC检验"));
  sections.push(createLeftParagraph("　　AUC采用梯形积分法计算，标准误、95%可信区间和Z检验采用Hanley-McNeil方法。"));

  if (data.rawRecords?.length) {
    sections.push(createLeftParagraph("附表1  ROC分析原始检测数据"));
    sections.push(createWordTable([
        new TableRow({ children: [createTableCell("序号"), createTableCell("样本属性"), createTableCell("检测值"), createTableCell("")] }),
        ...data.rawRecords.map((r: any) => new TableRow({
          children: [
            createTableCell(String(r.序号 ?? '')),
            createTableCell(String(r.样本属性 ?? '')),
            createTableCell(String(r.检测值 ?? '')),
            createTableCell("")
          ]
        }))
      ], [1200, 1800, 2400, 3600]));
  }

  try {
    const blob = await Packer.toBlob(makeDoc(sections));
    saveAs(blob, "九章IVD统计程序ROC分析方法和结果.docx");
  } catch (error) {
    console.error('Error generating Word document:', error);
  }
}

export async function generateSampleSizeWordReport(data: any) {
  const sections = [];
  sections.push(createCenterParagraph("九章IVD统计程序样本量计算方法和结果", true, 36));
  sections.push(createLeftParagraph("1、计算目的"));
  sections.push(createLeftParagraph("依据样本量估算公式，对定性设计和配对定量设计所需样本例数进行快速估算，为试验设计提供参考。"));

  const blocks = data.blocks || [];

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    sections.push(createLeftParagraph(`${i + 2}、${b.title}`));
    sections.push(createLeftParagraph("计算结果如下："));
    sections.push(createLeftParagraph(`表${i + 1}：${b.title}计算结果`));
    sections.push(
      new Table({
        ...tableStyle,
        rows: [
          new TableRow({ children: [createTableCell("参数"), createTableCell("值"), createTableCell(""), createTableCell("")] }),
          ...(b.params || []).map((p: any) =>
            new TableRow({
              children: [createTableCell(p.label), createTableCell(String(p.value)), createTableCell(""), createTableCell("")]
            })
          ),
          new TableRow({ children: [createTableCell("计算结果"), createTableCell(String(b.result)), createTableCell(""), createTableCell("")] }),
        ]
      })
    );
    sections.push(createLeftParagraph("注：结果取向上取整，以保证样本量不少于理论要求。"));
  }

  sections.push(createLeftParagraph("附：九章IVD统计程序统计学方法说明"));
  sections.push(createLeftParagraph("a) 定性设计方法1"));
  sections.push(createLeftParagraph("　　采用 n=Uα²×P(1-P)/δ² 进行估算。"));
  sections.push(createLeftParagraph("b) 定性设计方法2"));
  sections.push(createLeftParagraph("　　采用 n=(Uα+Uβ)²×P(1-P)/δ² 进行估算。"));
  sections.push(createLeftParagraph("c) 配对设计均数比较（定量）"));
  sections.push(createLeftParagraph("　　采用 n=((Uα+Uβ)×σ/δ)²+Uα²/2 进行估算。"));
  sections.push(createLeftParagraph("注意：计算方法均为设计参考，实际项目中还应结合脱落率、分层设计和法规要求进行修正。"));

  try {
    const blob = await Packer.toBlob(makeDoc(sections));
    saveAs(blob, "九章IVD统计程序样本量计算方法和结果.docx");
  } catch (error) {
    console.error('Error generating Word document:', error);
  }
}
