import { BadRequestException, ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkingHourDto, WorkingHourResponseDto, WorkingHoursQueryDto, } from './dto';

@Injectable()
export class WorkingHoursService {
    constructor(private readonly prisma: PrismaService) {}
    
    async getWorkingHours(
        userId: string,
        query: WorkingHoursQueryDto,
    ): Promise<WorkingHourResponseDto[]> {
        const from = this.parseDate(query.from);
        const to = this.parseDate(query.to);

        if (from > to) {
            throw new BadRequestException(
                'The from date must be before or equal to the to date!',
            );
        }

        const workerId = await this.getWorkerId(userId);
        const workingHours = await this.prisma.workingHour.findMany({
            where: {
                workerId,
                date: {
                    gte: from,
                    lte: to,
                },
            },
            orderBy: [
                { date: 'asc' },
                { startMinute: 'asc' },
            ],
            select: {
                id: true,
                date: true,
                startMinute: true,
                endMinute: true,
            },
        });

        return workingHours.map((workingHour) => ({
            id: workingHour.id,
            date: workingHour.date.toISOString().slice(0, 10),
            startMinute: workingHour.startMinute,
            endMinute: workingHour.endMinute,
        }));
    }

    async createWorkingHour(
        userId: string,
        dto: CreateWorkingHourDto,
    ): Promise<WorkingHourResponseDto[]> {
        const date = this.parseDate(dto.date);
        const interval = {
            startMinute: dto.startMinute,
            endMinute: dto.endMinute,
        };

        if (
            interval.startMinute < 480 ||
            interval.endMinute > 1200 ||
            interval.startMinute >= interval.endMinute
        ) {
            throw new BadRequestException('Working hours must be between 08:00 and 20:00!');
        }

        if (
            interval.startMinute % 30 !== 0 ||
            interval.endMinute % 30 !== 0
        ) {
            throw new BadRequestException('Working hours must use 30-minute intervals!');
        }

        const workerId = await this.getWorkerId(userId);

        return await this.prisma.$transaction(async (transaction) => {
            const existingIntervals =
                await transaction.workingHour.findMany({
                    where: {
                        workerId,
                        date,
                    },
                    select: {
                        startMinute: true,
                        endMinute: true,
                    },
                });

            const overlaps = existingIntervals.some(
                (existing) =>
                    interval.startMinute < existing.endMinute &&
                    interval.endMinute > existing.startMinute,
            );

            if (overlaps) {
                throw new ConflictException('Working hours cannot overlap!');
            }

            await transaction.workingHour.create({
                data: {
                    workerId,
                    date,
                    startMinute: interval.startMinute,
                    endMinute: interval.endMinute,
                },
            });

            const savedIntervals =
                await transaction.workingHour.findMany({
                    where: {
                        workerId,
                        date,
                    },
                    orderBy: {
                        startMinute: 'asc',
                    },
                    select: {
                        id: true,
                        date: true,
                        startMinute: true,
                        endMinute: true,
                    },
                });

            return savedIntervals.map((workingHour) => ({
                id: workingHour.id,
                date: dto.date,
                startMinute: workingHour.startMinute,
                endMinute: workingHour.endMinute,
            }));
        });
    }

    async deleteWorkingHour(
        userId: string,
        workingHourId: string,
    ): Promise<void> {
        const workerId = await this.getWorkerId(userId);
        const workingHour = await this.prisma.workingHour.findFirst({
            where: {
                id: workingHourId,
                workerId,
            },
            select: {
                id: true,
            },
        });

        if (!workingHour) {
            throw new NotFoundException('Working hour not found!');
        }

        await this.prisma.workingHour.delete({
            where: {
                id: workingHour.id,
            },
        });
    }

    private async getWorkerId(userId: string): Promise<string> {
        const worker = await this.prisma.worker.findUnique({
            where: { userId },
            select: { id: true },
        });

        if (!worker) {
            throw new NotFoundException('Worker profile not found!');
        }

        return worker.id;
    }

    private parseDate(date: string): Date {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            throw new BadRequestException('Date must use YYYY-MM-DD format');
        }

        const parsed = new Date(`${date}T00:00:00.000Z`);

        if (
            Number.isNaN(parsed.getTime()) ||
            parsed.toISOString().slice(0, 10) !== date
        ) {
            throw new BadRequestException('Invalid date!');
        }

        return parsed;
    }
}
