import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module";
import { GatewayModule } from "./gateway/gateway.module";

@Module({
  imports: [HealthModule, GatewayModule],
})
export class AppModule {}
