const axios = require('axios');

const testData = {
  nombre: 'Sucursal Centro1',
  horarioApertura: '08:01:00',
  horarioCierre: '23:01:00',
  activa: true,
  empresaId: 'd5aa0619-5193-4960-a059-d4c5431331e9',
  domicilio: {
    calle: 'Test Street',
    numero: '123',
    codigoPostal: '1234',
    localidad: 'Test City',
    pisoDpto: 1,
    numeroDpto: 101
  }
};

async function testUpdateSucursal() {
  try {
    console.log('🔄 Testing sucursal update...');
    console.log('Data:', JSON.stringify(testData, null, 2));
    
    const response = await axios.put(
      'http://localhost:3000/api/sucursales/550e8400-e29b-41d4-a716-446655440120',
      testData,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ Success:', response.data);
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
  }
}

testUpdateSucursal();
