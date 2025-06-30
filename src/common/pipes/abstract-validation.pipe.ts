import { PipeTransform, ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';

export class AbstractValidationPipe implements PipeTransform {
  constructor(
    private readonly options: Record<string, any> = {},
    private readonly validationGroups: Record<string, any> = {},
  ) {}

  async transform(value: any, metadata: ArgumentMetadata) {
    const { metatype } = metadata;
    if (!metatype || !this.toValidate(metadata)) {
      return value;
    }

    const type = this.validationGroups[metadata.type];
    if (!type) {
      return value;
    }

    const validationPipe = new ValidationPipe({
      ...this.options,
      exceptionFactory: (errors: ValidationError[]) => {
        return new BadRequestException(
          this.formatErrors(errors),
        );
      },
    });

    return validationPipe.transform(value, metadata);
  }

  private toValidate(metadata: ArgumentMetadata): boolean {
    const { metatype } = metadata;
    if (!metatype) {
      return false;
    }

    const types = [String, Boolean, Number, Array, Object];
    return !types.some(type => metatype === type);
  }

  private formatErrors(errors: ValidationError[]) {
    return errors.reduce((acc, error) => {
      const constraints = error.constraints 
        ? Object.values(error.constraints) 
        : [`Validation failed for ${error.property}`];
      
      acc[error.property] = constraints;
      
      if (error.children && error.children.length > 0) {
        const childErrors = this.formatErrors(error.children);
        Object.keys(childErrors).forEach(key => {
          acc[`${error.property}.${key}`] = childErrors[key];
        });
      }
      
      return acc;
    }, {});
  }
}