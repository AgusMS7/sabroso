import { Base } from '../../API/BaseAPIInterface';
import { RubroArticulo } from './RubroArticulo';
import { UnidadDeMedida } from './UnidadDeMedida';

export interface ArticuloInsumo extends Base {
  denominacion: string | null;
  urlImagen: string | null;
  precioCompra: number | null;
  stockActual: number | null;
  stockMinimo: number | null;
  precioVenta?: number | null;
  esParaElaborar?: boolean;
  unidadMedidaId?: string | number | null;
  rubroArticuloId?: string | number | null;
  idUnidadMedida?: string | number | null;
  idRubroArticulo?: string | number | null;
  unidadMedida?: UnidadDeMedida | null;
  rubroArticulo?: RubroArticulo | null;
  unidadMedidaNombre?: string | null;
  rubroArticuloNombre?: string | null;
  fechaAlta?: string | Date;
  fechaModificacion?: string | Date;
}
