import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, UseGuards, } from '@nestjs/common';
import { AccessTokenGuard, RolesGuard } from '../common/guards';
import { GetCurrentUserId, Roles } from '../common/decorators';
import { Role } from '@prisma/client';
import { CreateWorkingHourDto, WorkingHourResponseDto, WorkingHoursQueryDto, } from './dto';
import { WorkingHoursService } from './working-hours.service';

@Controller('working-hours')
export class WorkingHoursController {
    constructor(private readonly workingHoursService: WorkingHoursService) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    async getWorkingHours(
        @GetCurrentUserId() userId: string,
        @Query() query: WorkingHoursQueryDto,
    ): Promise<WorkingHourResponseDto[]> {
        return await this.workingHoursService.getWorkingHours(userId, query);
    }

    @Post()
    @UseGuards(AccessTokenGuard, RolesGuard)
    @Roles(Role.WORKER)
    @HttpCode(HttpStatus.CREATED)
    async createWorkingHour(
        @GetCurrentUserId() userId: string,
        @Body() dto: CreateWorkingHourDto,
    ): Promise<WorkingHourResponseDto[]> {
        return await this.workingHoursService.createWorkingHour(userId, dto);
    }

    @Delete(':workingHourId')
    @UseGuards(AccessTokenGuard, RolesGuard)
    @Roles(Role.WORKER)
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteWorkingHour(
        @GetCurrentUserId() userId: string,
        @Param('workingHourId', ParseUUIDPipe) workingHourId: string,
    ): Promise<void> {
        return await this.workingHoursService.deleteWorkingHour(userId, workingHourId);
    }
}
