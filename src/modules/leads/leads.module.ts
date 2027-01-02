import { Module } from "@nestjs/common";
import { DataBaseModule } from "src/database/database.module";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";
import { SharedModule } from "src/shared/shared.module";

@Module({
    imports:[DataBaseModule, SharedModule],
    controllers:[LeadsController],
    providers:[LeadsService],
    exports:[]
})

export class LeadsModule {}