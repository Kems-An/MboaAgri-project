"""Print the PostgreSQL DDL for all MboaAgri tables (useful for Amazon RDS): python export_schema.py > schema_postgres.sql"""
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

import models  # noqa: F401  (registers tables)
from database import Base

print("-- MboaAgri PostgreSQL schema (generated from SQLAlchemy models)\n")
for table in Base.metadata.sorted_tables:
    print(str(CreateTable(table).compile(dialect=postgresql.dialect())).strip() + ";\n")
    for idx in table.indexes:
        print(str(CreateIndex(idx).compile(dialect=postgresql.dialect())).strip() + ";")
    print()
