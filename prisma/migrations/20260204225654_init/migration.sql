-- CreateTable
CREATE TABLE "requests" (
    "id" BIGSERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "input_text" TEXT NOT NULL,
    "text_length" SMALLINT NOT NULL,
    "chart_type" VARCHAR(20),
    "chart_title" TEXT,
    "success" BOOLEAN NOT NULL,
    "echarts_config" JSONB,
    "error_message" TEXT,
    "processing_time_ms" INTEGER,

    CONSTRAINT "requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processing_steps" (
    "id" BIGSERIAL NOT NULL,
    "request_id" BIGINT NOT NULL,
    "step_type" VARCHAR(30) NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3) NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "success" BOOLEAN NOT NULL,
    "output" JSONB,
    "error_message" TEXT,

    CONSTRAINT "processing_steps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "requests_created_at_idx" ON "requests"("created_at");

-- CreateIndex
CREATE INDEX "requests_chart_type_idx" ON "requests"("chart_type");

-- CreateIndex
CREATE INDEX "requests_success_idx" ON "requests"("success");

-- CreateIndex
CREATE INDEX "processing_steps_request_id_idx" ON "processing_steps"("request_id");

-- CreateIndex
CREATE INDEX "processing_steps_step_type_idx" ON "processing_steps"("step_type");

-- AddForeignKey
ALTER TABLE "processing_steps" ADD CONSTRAINT "processing_steps_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
