import { Module } from '@nestjs/common';
import { PrismaModule } from '@modules/prisma';
import { StorageModule } from '@modules/storage';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [PrismaModule, StorageModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
