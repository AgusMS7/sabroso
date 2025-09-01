import { ChartData } from 'chart.js/auto';
import { RankedManufacturados } from '../Interfaces/Ranking/RankedManufacturados';

// CyberChic Palette for Charts
const cyberChicBgColors = [
  'rgba(0, 255, 255, 0.3)', // Cyan
  'rgba(255, 0, 255, 0.3)', // Magenta
  'rgba(0, 200, 255, 0.3)', // Light Blue variant
  'rgba(255, 100, 255, 0.3)', // Light Magenta variant
  'rgba(100, 255, 200, 0.3)', // Minty Cyan
  'rgba(200, 0, 200, 0.3)',   // Darker Magenta
  'rgba(0, 150, 150, 0.3)',   // Darker Cyan
  'rgba(255, 150, 150, 0.3)', // Light Pink/Reddish
  'rgba(150, 150, 255, 0.3)', // Light Purple
  'rgba(200, 200, 0, 0.3)',   // Olive/Yellowish
];

const cyberChicBorderColors = [
  'rgb(0, 255, 255)',    // Cyan
  'rgb(255, 0, 255)',    // Magenta
  'rgb(0, 200, 255)',    // Light Blue variant
  'rgb(255, 100, 255)',  // Light Magenta variant
  'rgb(100, 255, 200)',  // Minty Cyan
  'rgb(200, 0, 200)',    // Darker Magenta
  'rgb(0, 150, 150)',    // Darker Cyan
  'rgb(255, 150, 150)',  // Light Pink/Reddish
  'rgb(150, 150, 255)',  // Light Purple
  'rgb(200, 200, 0)',    // Olive/Yellowish
];

export interface BaseChartData {
  pointerLabel: string;
  data: number[];
  labels?: string | string[];
  rgbs?: string | string[];
  borderRgbs?: string | string[];
  borderWidth?: number;
}
interface MultiDataSetChart {
  labels?: string[];
  datasets: {
    data: number[];
    label: string;
    rgb?: string;
    borderRgb?: string;
    borderWidth?: number;
  }[];
}

interface ChartGenerator {
  chartData: RankedManufacturados[];
  dataToGraph: string[];
  labelToGraph?: string;
  charDataSeter: React.Dispatch<ChartData<any>>;
}
export const defineOnlyDatasetChart = (config: BaseChartData) => {
  try {
    // Validar los datos de entrada
    if (!config.data || config.data.length === 0) {
      console.error('No se proporcionaron datos para el gráfico');
      throw new Error('No se proporcionaron datos para el gráfico');
    }

    // Validar que tenemos la misma cantidad de etiquetas y datos
    if (Array.isArray(config.labels) && config.labels.length !== config.data.length) {
      console.warn(`Cantidad desigual de etiquetas (${config.labels.length}) y datos (${config.data.length})`);
      // Ajustar las etiquetas para que coincidan con los datos
      if (config.labels.length > config.data.length) {
        config.labels = config.labels.slice(0, config.data.length);
      } else {
        // Si faltan etiquetas, crear etiquetas genéricas
        const labelsLength = Array.isArray(config.labels) ? config.labels.length : 0;
        const additionalLabels = Array(config.data.length - labelsLength)
          .fill(0)
          .map((_, i) => `Elemento ${labelsLength + i + 1}`);
        config.labels = [...(Array.isArray(config.labels) ? config.labels : []), ...additionalLabels];
      }
    }

    // Usar la paleta CyberChic
    const defaultBgColors = cyberChicBgColors;
    const defaultBorderColors = cyberChicBorderColors;

    // Crear un array de colores basado en la cantidad de datos
    const getColors = (colors: string[] | string | undefined, defaultColors: string[]) => {
      if (!colors) return config.data.map((_, i) => defaultColors[i % defaultColors.length]);
      if (typeof colors === 'string') return Array(config.data.length).fill(colors);
      return colors.length >= config.data.length 
        ? colors 
        : [...colors, ...Array(config.data.length - colors.length).fill(0).map((_, i) => defaultColors[(colors.length + i) % defaultColors.length])];
    };

    const data = {
      labels: config.labels,
      datasets: [
        {
          label: config.pointerLabel,
          data: config.data,
          backgroundColor: getColors(config.rgbs, defaultBgColors),
          borderColor: getColors(config.borderRgbs, defaultBorderColors),
          borderWidth: config.borderWidth ?? 1,
        },
      ],
    };
    return data;
  } catch (error) {
    console.error('Error al definir el conjunto de datos del gráfico:', error);
    // Devolver un conjunto de datos vacío pero válido para evitar errores en los componentes de Chart.js
    return {
      labels: [],
      datasets: [{
        label: config.pointerLabel || 'Sin datos',
        data: [],
        backgroundColor: [],
        borderColor: [],
        borderWidth: 1,
      }],
    };
  }
};

export const defineMultiDatasetChart = (config: MultiDataSetChart) => {
  try {
    // Validar que hay datasets configurados
    if (!config.datasets || config.datasets.length === 0) {
      console.error('No se proporcionaron datasets para el gráfico');
      throw new Error('No se proporcionaron datasets para el gráfico');
    }

    // Validar y limpiar cada dataset
    const processedDatasets = config.datasets.map((dataset, index) => {
      if (!dataset.data || dataset.data.length === 0) {
        console.warn(`Dataset #${index + 1} (${dataset.label}) no contiene datos`);
        return null;
      }

      // Usar la paleta CyberChic para datasets múltiples (colores sólidos para bg y border)
      const defaultDatasetColors = cyberChicBorderColors; // Usar los colores de borde sólidos

      const rgb = dataset.rgb || defaultDatasetColors[index % defaultDatasetColors.length];
      const borderRgb = dataset.borderRgb || rgb;

      return {
        label: dataset.label || `Serie ${index + 1}`,
        data: dataset.data,
        backgroundColor: rgb, // rgb es un color sólido de cyberChicBorderColors
        borderColor: borderRgb,
        borderWidth: dataset.borderWidth ?? 2, // Quizás un poco más grueso para líneas
      };
    }).filter(dataset => dataset !== null);

    if (processedDatasets.length === 0) {
      console.error('Todos los datasets fueron filtrados por ser inválidos');
      throw new Error('Todos los datasets fueron filtrados por ser inválidos');
    }

    // Determinar el número máximo de puntos de datos para establecer etiquetas consistentes
    const maxDataLength = Math.max(...processedDatasets.map(ds => ds?.data.length || 0));

    // Crear o ajustar etiquetas si es necesario
    let labels = config.labels;
    if (!labels || labels.length !== maxDataLength) {
      console.warn(`Etiquetas no proporcionadas o inconsistentes. Generando etiquetas genéricas.`);
      labels = Array(maxDataLength).fill(0).map((_, i) => `Elemento ${i + 1}`);
    }

    const data = {
      labels: labels,
      datasets: processedDatasets as any, // Asegurar que el tipo se infiera correctamente después del filter
    };

    return data;
  } catch (error) {
    console.error('Error al definir el multi dataset del gráfico:', error);
    // Devolver un conjunto de datos vacío pero válido para evitar errores
    return {
      labels: [],
      datasets: [{
        label: 'Sin datos',
        data: [],
        backgroundColor: 'rgba(0, 0, 0, 0.1)',
        borderColor: 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
      }],
    };
  }
};

const generateVerticalBarChart = (config: ChartGenerator) => {
  try {
    if (!config.chartData || config.chartData.length === 0) {
      console.error('No hay datos disponibles para el gráfico vertical');
      return;
    }
    
    // Validar que los datos necesarios existen en el conjunto de datos
    if (!config.dataToGraph.every(key => config.chartData?.some(item => key in item))) {
      console.error(`Datos incorrectos: una o más propiedades (${config.dataToGraph.join(', ')}) no existen en los datos`);
      return;
    }
    
    const dataArray = config.dataToGraph.map((data) => {
      return config.chartData?.map((a) => {
        const value = a[data];
        // Asegurar que el valor es un número
        return typeof value === 'number' ? value : 0;
      }) || [];
    });

    const colorArray = [
      'rgba(255, 99, 132, 1)',
      'rgba(54, 162, 235, 1)',
      'rgba(255, 206, 86, 1)',
      'rgba(75, 192, 192, 1)',
      'rgba(153, 102, 255, 1)',
      'rgba(255, 159, 64, 1)',
    ];
    
    // Asegurar que tenemos etiquetas para cada dato
    let labels = config.chartData?.map((a:any) => {
      return String(a.denominacion ?? a.nombre ?? a.id ?? 'Elemento');
    }) || [];
    
    const verticalData = defineMultiDatasetChart({
      labels: labels,
      datasets: dataArray.map((data, index) => ({
        data: data,
        label: config.dataToGraph[index],
        borderRgb: index < colorArray.length ? colorArray[index] : colorArray[index % colorArray.length],
        rgb: index < colorArray.length ? colorArray[index] : colorArray[index % colorArray.length],
      })),
    });

    config.charDataSeter(verticalData as any);
  } catch (error) {
    console.error('Error al generar el gráfico vertical:', error);
  }
};

const generatePolarChart = (config: ChartGenerator) => {
  try {
    if (!config.chartData || config.chartData.length === 0) {
      console.error('No hay datos disponibles para el gráfico polar');
      return;
    }
    
    // Validar que la propiedad requerida existe
    const dataField = config.dataToGraph[0];
    if (!config.chartData.every(item => dataField in item)) {
      console.error(`Datos incorrectos: la propiedad '${dataField}' no existe en todos los datos`);
      return;
    }
    
    // Validar label
    if (!config.labelToGraph) {
      console.error('La etiqueta para el gráfico polar no está definida');
      return;
    }
    
    // Extraer y validar datos
    let data = config.chartData.map((a) => {
      const value = a[dataField];
      return typeof value === 'number' ? value : 0;
    });
    
  let labels = config.chartData.map((a:any) => String(a.denominacion ?? a.nombre ?? a.id ?? 'Elemento'));

    const polarData = defineOnlyDatasetChart({
      data: data,
      pointerLabel: config.labelToGraph,
      labels: labels,
    });

    config.charDataSeter(polarData as any);
  } catch (error) {
    console.error('Error al generar el gráfico polar:', error);
  }
};

const generatePieChart = (config: ChartGenerator) => {
  try {
    if (!config.chartData || config.chartData.length === 0) {
      console.error('No hay datos disponibles para el gráfico de torta');
      return;
    }
    
    // Validar que la propiedad requerida existe
    const dataField = config.dataToGraph[0];
    if (!config.chartData.every(item => dataField in item)) {
      console.error(`Datos incorrectos: la propiedad '${dataField}' no existe en todos los datos`);
      return;
    }
    
    // Validar label
    if (!config.labelToGraph) {
      console.error('La etiqueta para el gráfico de torta no está definida');
      return;
    }
    
    // Extraer y validar datos
    let data = config.chartData.map((a) => {
      const value = a[dataField];
      // Asegurar que el valor es un número y es positivo (los gráficos de torta no funcionan bien con valores negativos)
      return typeof value === 'number' ? Math.max(0, value) : 0;
    });
    
    // Si todos los valores son cero, no mostrar el gráfico
    if (data.every(val => val === 0)) {
      console.warn('Todos los valores son cero para el gráfico de torta');
      return;
    }
    
  let labels = config.chartData.map((a:any) => String(a.denominacion ?? a.nombre ?? a.id ?? 'Elemento'));

    // Colores personalizados para el gráfico de torta
    const backgroundColors = [
      'rgba(255, 99, 132, 0.6)',
      'rgba(54, 162, 235, 0.6)',
      'rgba(255, 206, 86, 0.6)',
      'rgba(75, 192, 192, 0.6)',
      'rgba(153, 102, 255, 0.6)',
      'rgba(255, 159, 64, 0.6)',
      'rgba(199, 199, 199, 0.6)',
      'rgba(83, 102, 255, 0.6)',
      'rgba(40, 159, 64, 0.6)',
      'rgba(205, 99, 132, 0.6)',
    ];
    
    const borderColors = [
      'rgba(255, 99, 132, 1)',
      'rgba(54, 162, 235, 1)',
      'rgba(255, 206, 86, 1)',
      'rgba(75, 192, 192, 1)',
      'rgba(153, 102, 255, 1)',
      'rgba(255, 159, 64, 1)',
      'rgba(159, 159, 159, 1)',
      'rgba(83, 102, 255, 1)',
      'rgba(40, 159, 64, 1)',
      'rgba(205, 99, 132, 1)',
    ];

    const pieData = defineOnlyDatasetChart({
      data: data,
      pointerLabel: config.labelToGraph,
      labels: labels,
      rgbs: data.map((_, i) => backgroundColors[i % backgroundColors.length]),
      borderRgbs: data.map((_, i) => borderColors[i % borderColors.length]),
    });

    config.charDataSeter(pieData as any);
  } catch (error) {
    console.error('Error al generar el gráfico de torta:', error);
  }
};

export { generatePieChart, generatePolarChart, generateVerticalBarChart };
