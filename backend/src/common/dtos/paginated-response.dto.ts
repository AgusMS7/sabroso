import { ApiProperty } from '@nestjs/swagger';

export class PaginationMetadata {
  @ApiProperty()
  totalItems: number;

  @ApiProperty()
  itemCount: number;

  @ApiProperty()
  itemsPerPage: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  currentPage: number;
}

export class PaginatedResponseDto<TData> {
  @ApiProperty({ isArray: true }) // Type TData will be set by ApiExtraModels in controller
  data: TData[];

  @ApiProperty({ type: () => PaginationMetadata })
  meta: PaginationMetadata;
} 