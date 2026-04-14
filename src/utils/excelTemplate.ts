import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

export function downloadExcelTemplate(projectType: 'quantitative' | 'qualitative' | 'semiQuantitative' | 'roc') {
  const template =
    projectType === 'roc'
      ? [
          ['序号', '样本属性', '检测值'],
          ['1', '1', '8'],
          ['2', '0', '12']
        ]
      : [
          ['序号', '考核盲号', '对比盲号', '考核试剂', '对比试剂'],
          ['1', 'A37', 'B27', projectType === 'semiQuantitative' ? '1' : '3.87', projectType === 'semiQuantitative' ? '1' : '3.65'],
          ['2', 'A405', 'B40', projectType === 'semiQuantitative' ? '2' : '3.66', projectType === 'semiQuantitative' ? '2' : '3.73']
        ];

  const ws = XLSX.utils.aoa_to_sheet(template);
  
  // Set column widths
  ws['!cols'] =
    projectType === 'roc'
      ? [
          { wch: 8 },
          { wch: 10 },
          { wch: 10 }
        ]
      : [
          { wch: 8 },
          { wch: 12 },
          { wch: 12 },
          { wch: 12 },
          { wch: 12 }
        ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  
  // Generate buffer
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  
  saveAs(blob, projectType === 'roc' ? 'ROC数据导入模板.xlsx' : '数据导入模板.xlsx');
}
