from dataclasses import dataclass, field as dc_field

COMMON_FIELDS = [
    "party1_company", "party1_name", "party1_title", "party1_address",
    "party2_company", "party2_name", "party2_title", "party2_address",
    "effective_date", "governing_law", "jurisdiction",
]

SUPPORTED_SLUGS = {
    "mutual-nda", "mutual-nda-coverpage",
    "csa", "design-partner-agreement", "sla", "psa",
    "dpa", "software-license-agreement", "partnership-agreement",
    "pilot-agreement", "baa", "ai-addendum",
}


@dataclass
class DocConfig:
    name: str
    party1_role: str = "Party 1"
    party2_role: str = "Party 2"
    extra_fields: list[str] = dc_field(default_factory=list)
    field_hints: dict[str, str] = dc_field(default_factory=dict)

    def all_fields(self) -> list[str]:
        return COMMON_FIELDS + self.extra_fields

    def empty_fields(self) -> dict[str, str]:
        return {f: "" for f in self.all_fields()}


DOC_CONFIGS: dict[str, DocConfig] = {
    "csa": DocConfig(
        name="Cloud Service Agreement",
        party1_role="Provider",
        party2_role="Customer",
        extra_fields=["product_name", "subscription_period"],
        field_hints={
            "product_name": "name of the cloud service or product",
            "subscription_period": "subscription period (e.g., '1 year')",
        },
    ),
    "design-partner-agreement": DocConfig(
        name="Design Partner Agreement",
        party1_role="Provider",
        party2_role="Partner",
        extra_fields=["product_name", "program_description"],
        field_hints={
            "product_name": "name of the product being tested",
            "program_description": "brief description of the design partner program",
        },
    ),
    "sla": DocConfig(
        name="Service Level Agreement",
        party1_role="Provider",
        party2_role="Customer",
        extra_fields=["product_name", "uptime_commitment"],
        field_hints={
            "product_name": "name of the service",
            "uptime_commitment": "uptime commitment percentage (e.g., '99.9%')",
        },
    ),
    "psa": DocConfig(
        name="Professional Services Agreement",
        party1_role="Provider",
        party2_role="Customer",
        extra_fields=["services_description"],
        field_hints={
            "services_description": "one-sentence description of the services to be performed",
        },
    ),
    "dpa": DocConfig(
        name="Data Processing Agreement",
        party1_role="Controller",
        party2_role="Processor",
        extra_fields=["data_types", "processing_purpose"],
        field_hints={
            "data_types": "types of personal data (e.g., 'name, email, IP address')",
            "processing_purpose": "purpose of data processing",
        },
    ),
    "software-license-agreement": DocConfig(
        name="Software License Agreement",
        party1_role="Licensor",
        party2_role="Licensee",
        extra_fields=["product_name", "license_type"],
        field_hints={
            "product_name": "name of the software",
            "license_type": "license type (e.g., 'perpetual, non-exclusive')",
        },
    ),
    "partnership-agreement": DocConfig(
        name="Partnership Agreement",
        party1_role="Party 1",
        party2_role="Party 2",
        extra_fields=["partnership_purpose"],
        field_hints={
            "partnership_purpose": "purpose or goals of the partnership",
        },
    ),
    "pilot-agreement": DocConfig(
        name="Pilot Agreement",
        party1_role="Provider",
        party2_role="Customer",
        extra_fields=["product_name", "pilot_period"],
        field_hints={
            "product_name": "name of the product being piloted",
            "pilot_period": "pilot period (e.g., '30 days')",
        },
    ),
    "baa": DocConfig(
        name="Business Associate Agreement",
        party1_role="Covered Entity",
        party2_role="Business Associate",
        extra_fields=["services_description", "phi_types"],
        field_hints={
            "services_description": "description of services involving PHI",
            "phi_types": "types of Protected Health Information involved",
        },
    ),
    "ai-addendum": DocConfig(
        name="AI Addendum",
        party1_role="Provider",
        party2_role="Customer",
        extra_fields=["product_name", "model_description"],
        field_hints={
            "product_name": "name of the AI product or service",
            "model_description": "brief description of the AI model or service",
        },
    ),
}
