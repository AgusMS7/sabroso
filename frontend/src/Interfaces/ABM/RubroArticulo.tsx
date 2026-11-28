import { Base } from '../../API/BaseAPIInterface';

export interface RubroArticulo extends Base {
  denominacion: string | null;
  rubroPadre?: RubroArticulo | null;
  idRubroPadre?: string | number | null;
  subRubros?: RubroArticulo[] | null;
  activo?: boolean;
  fechaAlta?: string | Date;
  fechaModificacion?: string | Date;
}
