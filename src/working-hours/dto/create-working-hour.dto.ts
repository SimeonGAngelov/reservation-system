import { IsDateString, IsInt } from 'class-validator';

export class CreateWorkingHourDto {
    @IsDateString()
    date: string;

    @IsInt()
    startMinute: number;

    @IsInt()
    endMinute: number;
}
