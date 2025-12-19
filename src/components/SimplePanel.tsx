import React, { useState } from 'react';
import { PanelProps } from '@grafana/data';
import { SimpleOptions } from 'types';
import { css } from '@emotion/css';
import { useStyles2, useTheme2 } from '@grafana/ui';

interface Props extends PanelProps<SimpleOptions> {}

const getStyles = () => {
  return {
    wrapper: css`
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      font-family: Arial, sans-serif;
    `,
    chartContainer: css`
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      padding: 10px 10px 0 10px;
      border-bottom: 2px solid #444;
      display: flex;
      flex-direction: column;
    `,
    tableContainer: css`
      position: absolute;
      left: 0;
      right: 0;
      bottom: 30px;
      padding: 10px;
      overflow: auto; 
    `,
    searchBox: css`
      width: 100%;
      padding: 5px;
      margin-bottom: 5px;
      background: #222;
      border: 1px solid #444;
      color: white;
      border-radius: 4px;
    `,
    statsBar: css`
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 30px;
      background: rgba(0, 100, 255, 0.1);
      border-top: 1px solid #333;
      display: flex;
      align-items: center;
      justify-content: space-around;
      font-size: 11px;
      color: #ccc;
    `,
    table: css`
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    `,
    th: css`
      text-align: left;
      padding: 5px;
      background: rgba(255, 255, 255, 0.1);
      position: sticky; top: 0;
      z-index: 1;
      border-bottom: 1px solid #555;
      cursor: pointer; 
      user-select: none;
      &:hover {
        background: rgba(255, 255, 255, 0.2); 
      }
    `,
    td: css`
      padding: 5px;
      border-bottom: 1px solid #333;
    `
  };
};

export const SimplePanel: React.FC<Props> = ({ options, data, width, height }) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  
  
  const [searchTerm, setSearchTerm] = useState("");
  
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  if (data.series.length === 0) return <div>Veri Yok</div>;

  const frame = data.series[0];
  const fields = frame.fields;
  const isTimeData = fields[0].type === 'time';

  
  let rows: any[] = [];
  for (let i = 0; i < frame.length; i++) {
    let rowObj: any = {};
    fields.forEach((f) => {
      rowObj[f.name] = f.values.get(i);
    });
    rows.push(rowObj);
  }

  
  let processedRows = rows.filter(row => {
    if (searchTerm === "") return true;
    return Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  
  if (sortConfig !== null) {
    processedRows.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      
      if (!isNaN(Number(aValue)) && !isNaN(Number(bValue))) {
        aValue = Number(aValue);
        bValue = Number(bValue);
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  
  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  
  const contentHeight = height - 30;
  const halfHeight = contentHeight / 2;
  const chartDrawHeight = halfHeight - 40; 

  
  let chartBars: JSX.Element[] = []; 
  let stats = { max: 0, min: 0, avg: 0 };
  let avgLineY = 0;

  if (!isTimeData) {
    const scoreKey = Object.keys(rows[0] || {}).find(key => typeof rows[0][key] === 'number');
    const nameKey = Object.keys(rows[0] || {}).find(key => typeof rows[0][key] === 'string');

    if (scoreKey) {
      
      const scores = processedRows.map(r => Number(r[scoreKey]) || 0);
      
      if (scores.length > 0) {
        stats.max = Math.max(...scores);
        stats.min = Math.min(...scores);
        const sum = scores.reduce((a, b) => a + b, 0);
        stats.avg = Math.round(sum / scores.length);
      }

      const barWidth = (width - 40) / (scores.length || 1);
      const avgHeight = (stats.avg / (stats.max || 100)) * chartDrawHeight;
      avgLineY = chartDrawHeight - avgHeight;

      chartBars = processedRows.map((row, i) => {
        const val = Number(row[scoreKey]) || 0;
        const name = nameKey ? String(row[nameKey]) : '';
        const barH = (val / (stats.max || 100)) * chartDrawHeight;
        const color = val >= stats.avg ? theme.colors.success.main : theme.colors.error.main;

        return (
          <g key={i}>
            <rect 
              x={i * barWidth + 10} 
              y={chartDrawHeight - barH} 
              width={barWidth - 10} 
              height={barH} 
              fill={color}
            >
              <title>{`${name}: ${val} Puan`}</title> 
            </rect>

            <text 
              x={i * barWidth + 10 + (barWidth - 10)/2} 
              y={chartDrawHeight - barH - 5} 
              fill="white" 
              textAnchor="middle" 
              fontSize="11"
            >
              {val}
            </text>
          </g>
        );
      });
    }
  }

  return (
    <div className={styles.wrapper}>
      
      {/* GRAFİK BÖLÜMÜ */}
      {!isTimeData && (
        <div className={styles.chartContainer} style={{ height: halfHeight + 'px' }}>
          <h4 style={{ margin: '0 0 5px 0', color: 'orange' }}>📊 Sınıf Analizi</h4>
          <svg width={width} height={chartDrawHeight} style={{ overflow: 'visible' }}>
            {chartBars}
            {processedRows.length > 0 && (
              <>
                <line x1="0" y1={avgLineY} x2={width} y2={avgLineY} stroke="yellow" strokeWidth="2" strokeDasharray="5,5" opacity="0.7"/>
                <text x={width - 50} y={avgLineY - 5} fill="yellow" fontSize="10">Ort: {stats.avg}</text>
              </>
            )}
          </svg>
        </div>
      )}

      {/* TABLO BÖLÜMÜ */}
      <div 
        className={styles.tableContainer}
        style={{ 
          height: isTimeData ? contentHeight + 'px' : halfHeight + 'px', 
          top: isTimeData ? 0 : halfHeight + 'px' 
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
           <h4 style={{ margin: '0 0 5px 0', color: 'lightblue' }}>
             {isTimeData ? "📅 Zaman Serisi" : "📋 Detaylı Liste"}
           </h4>
           <span style={{fontSize: '10px', color: 'gray'}}>{processedRows.length} Kayıt</span>
        </div>

        {!isTimeData && (
          <input 
            type="text" 
            className={styles.searchBox} 
            placeholder="🔍 İsim veya Not Ara..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        )}
        
        <table className={styles.table}>
          <thead>
            <tr>
              {fields.map((f, i) => (
                <th 
                  key={i} 
                  className={styles.th}
                  onClick={() => requestSort(f.name)} // TIKLAMA OLAYI
                >
                  {f.name}
                  {/* Sıralama Okları */}
                  {sortConfig?.key === f.name ? (sortConfig.direction === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {processedRows.map((row, r) => (
              <tr key={r}>
                {fields.map((f, c) => (
                  <td key={c} className={styles.td}>{String(row[f.name])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* İSTATİSTİK ŞERİDİ */}
      <div className={styles.statsBar}>
        {isTimeData ? (
           <span>Ayşenur Fil - 2023502126</span>
        ) : (
          <>
            <span>📈 Max: {stats.max}</span>
            <span>📉 Min: {stats.min}</span>
            <span style={{color: 'yellow', fontWeight: 'bold'}}>📏 Ort: {stats.avg}</span>
          </>
        )}
      </div>
      
    </div>
  );
};