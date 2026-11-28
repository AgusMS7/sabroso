import axios from 'axios';
import { API_CONFIG } from '../config/ApiConfig';

export class HealthService {
  private static baseUrl = API_CONFIG.BASE_URL.replace('/api', '');

  static async checkBackendHealth() {
    try {
      console.log('🏥 Verificando salud del backend...', this.baseUrl);
      
      const response = await axios.get(`${this.baseUrl}/health`, {
        timeout: 5000
      });

      console.log('✅ Backend funcionando:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Backend no disponible:', (error as Error).message);
      throw error;
    }
  }

  static async checkApiHealth() {
    try {
      console.log('🏥 Verificando salud del API...', this.baseUrl);
      
      const response = await axios.get(`${this.baseUrl}/health/api`, {
        timeout: 5000
      });

      console.log('✅ API funcionando:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ API no disponible:', (error as Error).message);
      throw error;
    }
  }

  static async checkFullConnectivity() {
    try {
      const results = await Promise.allSettled([
        this.checkBackendHealth(),
        this.checkApiHealth()
      ]);

      const backendOk = results[0].status === 'fulfilled';
      const apiOk = results[1].status === 'fulfilled';

      console.log('📊 Resumen de conectividad:', {
        backend: backendOk ? '✅' : '❌',
        api: apiOk ? '✅' : '❌',
        overall: backendOk && apiOk ? '✅ TODO OK' : '❌ HAY PROBLEMAS'
      });

      return {
        backend: backendOk,
        api: apiOk,
        healthy: backendOk && apiOk,
        results
      };
    } catch (error) {
      console.error('❌ Error en verificación de conectividad:', error);
      return {
        backend: false,
        api: false,
        healthy: false,
        error: (error as Error).message
      };
    }
  }
}
