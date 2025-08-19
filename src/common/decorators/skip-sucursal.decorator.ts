import { SetMetadata } from '@nestjs/common';

export const SKIP_SUCURSAL_KEY = 'skipSucursal';
export const SkipSucursal = () => SetMetadata(SKIP_SUCURSAL_KEY, true);
