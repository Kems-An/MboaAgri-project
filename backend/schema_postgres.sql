-- MboaAgri PostgreSQL schema (generated from SQLAlchemy models)

CREATE TABLE users (
	id SERIAL NOT NULL, 
	full_name VARCHAR(120) NOT NULL, 
	email VARCHAR(190) NOT NULL, 
	phone VARCHAR(30), 
	hashed_password VARCHAR(255) NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	region VARCHAR(60), 
	organisation VARCHAR(150), 
	preferred_language VARCHAR(5) NOT NULL, 
	cooperative_code VARCHAR(20), 
	created_at TIMESTAMP WITH TIME ZONE, 
	last_login_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE INDEX ix_users_id ON users (id);
CREATE UNIQUE INDEX ix_users_cooperative_code ON users (cooperative_code);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE INDEX ix_users_role ON users (role);

CREATE TABLE cooperative_memberships (
	id SERIAL NOT NULL, 
	cooperative_id INTEGER NOT NULL, 
	farmer_id INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_coop_farmer UNIQUE (cooperative_id, farmer_id), 
	FOREIGN KEY(cooperative_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(farmer_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_cooperative_memberships_farmer_id ON cooperative_memberships (farmer_id);
CREATE INDEX ix_cooperative_memberships_id ON cooperative_memberships (id);
CREATE INDEX ix_cooperative_memberships_cooperative_id ON cooperative_memberships (cooperative_id);

CREATE TABLE farms (
	id SERIAL NOT NULL, 
	owner_id INTEGER NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	region VARCHAR(60) NOT NULL, 
	locality VARCHAR(150), 
	size_hectares FLOAT NOT NULL, 
	soil_type VARCHAR(80), 
	water_source VARCHAR(80), 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(owner_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_farms_id ON farms (id);
CREATE INDEX ix_farms_owner_id ON farms (owner_id);

CREATE TABLE investment_plans (
	id SERIAL NOT NULL, 
	investor_id INTEGER NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	crop VARCHAR(30) NOT NULL, 
	region VARCHAR(60) NOT NULL, 
	locality VARCHAR(150), 
	land_size_ha FLOAT NOT NULL, 
	budget_xaf FLOAT NOT NULL, 
	irrigation VARCHAR(20) NOT NULL, 
	land_tenure VARCHAR(20) NOT NULL, 
	soil_tested VARCHAR(20) NOT NULL, 
	has_buyer VARCHAR(20) NOT NULL, 
	expected_price_xaf_per_kg FLOAT, 
	planting_month INTEGER, 
	notes TEXT, 
	status VARCHAR(20) NOT NULL, 
	calculation JSON, 
	ai_content JSON, 
	ai_provider VARCHAR(40), 
	language VARCHAR(5) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE, 
	updated_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(investor_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_investment_plans_investor_id ON investment_plans (investor_id);
CREATE INDEX ix_investment_plans_id ON investment_plans (id);

CREATE TABLE crop_records (
	id SERIAL NOT NULL, 
	farm_id INTEGER NOT NULL, 
	crop VARCHAR(80) NOT NULL, 
	variety VARCHAR(80), 
	area_hectares FLOAT NOT NULL, 
	planting_date DATE, 
	expected_harvest_date DATE, 
	actual_harvest_date DATE, 
	harvest_quantity_kg FLOAT, 
	status VARCHAR(20) NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(farm_id) REFERENCES farms (id) ON DELETE CASCADE
);

CREATE INDEX ix_crop_records_id ON crop_records (id);
CREATE INDEX ix_crop_records_farm_id ON crop_records (farm_id);

CREATE TABLE inventory_items (
	id SERIAL NOT NULL, 
	farm_id INTEGER NOT NULL, 
	item_type VARCHAR(20) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	quantity FLOAT NOT NULL, 
	unit VARCHAR(20) NOT NULL, 
	notes TEXT, 
	updated_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(farm_id) REFERENCES farms (id) ON DELETE CASCADE
);

CREATE INDEX ix_inventory_items_farm_id ON inventory_items (farm_id);
CREATE INDEX ix_inventory_items_id ON inventory_items (id);

CREATE TABLE produce_listings (
	id SERIAL NOT NULL, 
	farm_id INTEGER NOT NULL, 
	created_by_id INTEGER, 
	crop VARCHAR(80) NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	description TEXT, 
	quantity_kg FLOAT NOT NULL, 
	asking_price_xaf_per_kg FLOAT NOT NULL, 
	quality_notes VARCHAR(200), 
	available_from DATE, 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE, 
	updated_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(farm_id) REFERENCES farms (id) ON DELETE CASCADE, 
	FOREIGN KEY(created_by_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX ix_produce_listings_farm_id ON produce_listings (farm_id);
CREATE INDEX ix_produce_listings_crop ON produce_listings (crop);
CREATE INDEX ix_produce_listings_status ON produce_listings (status);
CREATE INDEX ix_produce_listings_id ON produce_listings (id);

CREATE TABLE enquiries (
	id SERIAL NOT NULL, 
	listing_id INTEGER NOT NULL, 
	buyer_id INTEGER NOT NULL, 
	quantity_kg FLOAT NOT NULL, 
	message TEXT, 
	buyer_contact VARCHAR(80), 
	status VARCHAR(20) NOT NULL, 
	seller_response TEXT, 
	created_at TIMESTAMP WITH TIME ZONE, 
	updated_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(listing_id) REFERENCES produce_listings (id) ON DELETE CASCADE, 
	FOREIGN KEY(buyer_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_enquiries_id ON enquiries (id);
CREATE INDEX ix_enquiries_listing_id ON enquiries (listing_id);
CREATE INDEX ix_enquiries_buyer_id ON enquiries (buyer_id);

CREATE TABLE farm_activities (
	id SERIAL NOT NULL, 
	farm_id INTEGER NOT NULL, 
	crop_id INTEGER, 
	activity_type VARCHAR(30) NOT NULL, 
	activity_date DATE NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	quantity_kg FLOAT, 
	cost_xaf FLOAT, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(farm_id) REFERENCES farms (id) ON DELETE CASCADE, 
	FOREIGN KEY(crop_id) REFERENCES crop_records (id) ON DELETE SET NULL
);

CREATE INDEX ix_farm_activities_id ON farm_activities (id);
CREATE INDEX ix_farm_activities_farm_id ON farm_activities (farm_id);

