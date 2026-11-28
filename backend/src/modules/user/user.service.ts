// user.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, FindOptionsWhere } from 'typeorm';
import { BaseService } from '../../common/bases/base.service';
import { User } from '../../domain/entities/user.entity';
import { plainToInstance } from 'class-transformer';
import { ErrorManager } from 'src/common/exception/error.manager';
import { SerializerUserDto } from 'src/domain/dtos/user/user-serializer.dto';
import { CreateUserDto, UpdateUserDto } from 'src/domain/dtos/user/user.dto';

@Injectable()
export class UserService extends BaseService<
  User,
  CreateUserDto,
  UpdateUserDto
> {
  constructor(
    @InjectRepository(User) protected userRepository: Repository<User>,
  ) {
    super(userRepository);
  }

  async createUser(createUserDto: CreateUserDto) {
    try {
      const { auth0Id, username, role } = createUserDto;

      // Verifica si ya existe un usuario con el mismo auth0Id o username
      const existingUser = await this.userRepository.findOne({
        where: [{ auth0Id }, { username }],
      });

      if (existingUser) {
        throw new ErrorManager(
          'Ya existe un usuario con ese auth0Id o username',
          400,
        );
      }

      const user = this.userRepository.create({
        auth0Id,
        username,
        role,
      });

      const savedUser = await this.userRepository.save(user);
      return plainToInstance(SerializerUserDto, savedUser);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async getAll(
    page: number = 1,
    limit: number = 10,
    filters?: { auth0Id?: string; email?: string; role?: string },
  ): Promise<{
    users: User[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const where: FindOptionsWhere<User> & { email?: string } = {
        deletedAt: IsNull(),
      };

      if (filters?.auth0Id) {
        where.auth0Id = filters.auth0Id;
      }
      if (filters?.email) {
        where.email = filters.email;
      }
      if (filters?.role) {
        where.role = filters.role as User['role'];
      }

      const [data, total] = await this.userRepository.findAndCount({
        where,
        skip: (page - 1) * limit,
        take: limit,
      });

      return {
        users: data,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async getOne(id: string): Promise<User> {
    try {
      const user = await this.userRepository.findOne({
        where: { id },
      });

      if (!user) {
        throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
      }

      return user;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    try {
      const user = await this.getOne(id);

      Object.assign(user, updateUserDto);

      return await this.userRepository.save(user);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async softDelete(id: string): Promise<{ message: string }> {
    try {
      const user = await this.getOne(id);

      await this.userRepository.softRemove(user);

      return { message: 'Usuario eliminado correctamente' };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async recover(id: string): Promise<{ message: string }> {
    try {
      const user = await this.userRepository.findOne({
        where: { id },
        withDeleted: true,
      });

      if (!user || !user.deletedAt) {
        throw new NotFoundException(
          `Usuario con ID ${id} no encontrado o no eliminado`,
        );
      }

      await this.userRepository.recover(user);

      return { message: 'Usuario recuperado correctamente' };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async findByAuth0Id(auth0Id: string) {
    try {
      const user = await this.userRepository.findOne({
        where: { auth0Id },
      });

      if (!user) {
        throw new NotFoundException(
          `Usuario con Auth0 ID ${auth0Id} no encontrado`,
        );
      }

      return plainToInstance(SerializerUserDto, user);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
