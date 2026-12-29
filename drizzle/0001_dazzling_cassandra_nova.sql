ALTER TABLE `clientes` ADD `pausada_hasta` integer;--> statement-breakpoint
ALTER TABLE `clientes` ADD `ultimo_cambio_pausa` integer;--> statement-breakpoint
ALTER TABLE `clientes` ADD `plan_siguiente_id` integer REFERENCES planes(id);--> statement-breakpoint
ALTER TABLE `clientes` ADD `plan_siguiente_desde` integer;--> statement-breakpoint
ALTER TABLE `clientes` ADD `cambios_plan` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `clientes` ADD `anio_cambios` integer;