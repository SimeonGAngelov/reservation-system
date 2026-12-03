import { IsDateString } from 'class-validator';

export class WorkingHoursQueryDto {
    @IsDateString()
    from: string;

    @IsDateString()
    to: string;
}
