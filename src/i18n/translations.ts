import type { Language } from "../types";

/**
 * MboaAgri interface text. English (default) and French only.
 * The French dictionary is typed against the English one, so a missing key is a compile error.
 * Placeholders use {name} syntax.
 */
export const en = {
  // ---- common
  "common.actions": "Actions", "common.all": "All", "common.all_statuses": "All statuses", "common.back_home": "Back to home",
  "common.cancel": "Cancel", "common.close": "Close", "common.confirm": "Confirm", "common.copied": "Copied to clipboard",
  "common.copy": "Copy", "common.delete": "Delete", "common.delete_confirm": "Are you sure you want to delete this record? This cannot be undone.",
  "common.deleted": "Deleted successfully", "common.edit": "Edit", "common.language": "Language", "common.loading": "Loading…",
  "common.need_farm": "Register at least one farm first (Farms menu) before adding records here.", "common.no_results": "No results found",
  "common.reset": "Reset", "common.save": "Save", "common.saved": "Saved successfully", "common.search": "Search", "common.select": "Select…",
  "common.skip_to_content": "Skip to content", "common.updated": "Updated", "common.view": "View", "common.you": "You",

  // ---- navigation
  "nav.main": "Main navigation", "nav.menu": "Open menu", "nav.overview": "Overview", "nav.account": "My account",
  "nav.plan_new": "New investment plan", "nav.plans": "My investment plans", "nav.farms": "Farms", "nav.crops": "Crops",
  "nav.activities": "Farm activities", "nav.inventory": "Inventory", "nav.listings": "Produce listings", "nav.enquiries": "Buyer enquiries",
  "nav.ai_summary": "AI farm summary", "nav.cooperatives": "Cooperatives", "nav.members": "Members", "nav.marketplace": "Marketplace",
  "nav.my_enquiries": "My enquiries", "nav.users": "Users", "nav.records": "Platform records",

  // ---- roles
  "role.INVESTOR": "Investor", "role.FARMER": "Farmer", "role.COOPERATIVE": "Cooperative", "role.BUYER": "Buyer", "role.ADMIN": "Administrator",
  "role_desc.INVESTOR": "Plan agricultural investments with calculated budgets and AI-drafted guidance.",
  "role_desc.FARMER": "Manage your farms, crops, activities and inventory, and sell your produce.",
  "role_desc.COOPERATIVE": "Manage authorised member farm records and list produce together.",
  "role_desc.BUYER": "Browse produce listings, filter by crop and region, and send enquiries.",
  "role_desc.ADMIN": "Manage accounts, roles and platform records.",

  // ---- statuses / enums
  "status.ACTIVE": "Active", "status.SUSPENDED": "Suspended", "status.PLANNED": "Planned", "status.GROWING": "Growing", "status.HARVESTED": "Harvested",
  "status.DONE": "Done", "status.DRAFT": "Draft", "status.CLOSED": "Closed", "status.NEW": "New", "status.RESPONDED": "Responded", "status.SAVED": "Saved",
  "activity.LAND_PREPARATION": "Land preparation", "activity.PLANTING": "Planting", "activity.WEEDING": "Weeding", "activity.HARVESTING": "Harvesting", "activity.OTHER": "Other",
  "inventory.INPUT": "Input", "inventory.PRODUCE": "Produce",
  "unit.kg": "kg", "unit.g": "g", "unit.bags": "bags", "unit.litres": "litres", "unit.units": "units", "unit.plants": "plants",
  "choice.yes": "Yes", "choice.no": "No", "choice.unknown": "Not sure",
  "tenure.owned": "Owned", "tenure.leased": "Leased", "tenure.unknown": "Not sure",
  "sort.newest": "Newest first", "sort.price_asc": "Price: low to high", "sort.price_desc": "Price: high to low", "sort.quantity_desc": "Largest quantity",

  // ---- crops / regions / months / cost categories
  "crop.maize": "Maize", "crop.beans": "Beans", "crop.tomatoes": "Tomatoes", "crop.cassava": "Cassava", "crop.plantain": "Plantain",
  "crop.groundnuts": "Groundnuts", "crop.cocoa": "Cocoa", "crop.coffee": "Coffee", "crop.yams": "Yams", "crop.rice": "Rice", "crop.other": "Other",
  "region.Adamawa": "Adamawa", "region.Centre": "Centre", "region.East": "East", "region.Far North": "Far North", "region.Littoral": "Littoral",
  "region.North": "North", "region.Northwest": "North-West", "region.West": "West", "region.South": "South", "region.Southwest": "South-West",
  "month.1": "January", "month.2": "February", "month.3": "March", "month.4": "April", "month.5": "May", "month.6": "June",
  "month.7": "July", "month.8": "August", "month.9": "September", "month.10": "October", "month.11": "November", "month.12": "December",
  "cat.land_preparation": "Land preparation", "cat.seeds": "Seeds / seedlings", "cat.fertiliser": "Fertiliser", "cat.crop_protection": "Crop protection",
  "cat.labour": "Labour", "cat.irrigation_water": "Irrigation / water", "cat.transport_post_harvest": "Transport & post-harvest", "cat.packaging_storage": "Packaging & storage",

  // ---- form fields
  "field.activity_type": "Activity type", "field.actual_harvest": "Actual harvest date", "field.area_ha": "Area (ha)", "field.asking_price": "Asking price (XAF/kg)",
  "field.available_from": "Available from", "field.contact": "Contact", "field.cost_xaf": "Cost (XAF)", "field.crop": "Crop", "field.crop_other": "Crop name",
  "field.crop_record": "Crop record", "field.date": "Date", "field.description": "Description", "field.email": "Email", "field.expected_harvest": "Expected harvest",
  "field.farm": "Farm", "field.farm_name": "Farm name", "field.full_name": "Full name", "field.harvest_qty": "Harvest quantity (kg)", "field.item_name": "Item name",
  "field.item_type": "Type", "field.listing_title": "Listing title", "field.locality": "Locality / village", "field.message": "Message", "field.notes": "Notes",
  "field.organisation": "Organisation", "field.owner": "Owner", "field.password": "Password", "field.phone": "Phone", "field.planting_date": "Planting date",
  "field.quality_notes": "Quality notes", "field.quantity": "Quantity", "field.quantity_kg": "Quantity (kg)", "field.region": "Region", "field.role": "Role",
  "field.size_ha": "Size (ha)", "field.soil_type": "Soil type", "field.status": "Status", "field.unit": "Unit", "field.updated": "Updated", "field.variety": "Variety",
  "field.water_source": "Water source",

  // ---- errors
  "err.generic": "Something went wrong. Please try again.", "err.required": "This field is required", "err.invalid_email": "Enter a valid email address",
  "err.invalid_field": "Invalid value", "err.invalid_number": "Enter a valid number", "err.invalid_phone": "Enter a valid phone number",
  "err.invalid_quantity": "Enter a quantity greater than zero", "err.min_value": "Value must be at least {min}", "err.positive_number": "Enter a number greater than zero",
  "err.password_mismatch": "Passwords do not match", "err.weak_password": "Use at least 8 characters with letters and digits",
  "err.validation_error": "Please check the form fields and try again", "err.not_authenticated": "Please sign in to continue", "err.invalid_token": "Your session has expired. Please sign in again.",
  "err.account_suspended": "This account is suspended. Please contact an administrator.", "err.forbidden_role": "Your role does not allow this action", "err.forbidden": "You do not have permission to do this",
  "err.not_found": "Record not found", "err.invalid_credentials": "Incorrect email or password", "err.email_taken": "An account with this email already exists",
  "err.wrong_password": "Current password is incorrect", "err.too_many_attempts": "Too many failed attempts. Please wait a few minutes and try again.",
  "err.network_error": "Cannot reach the server. Check your connection and that the backend is running.", "err.server_error": "Server error. Please try again later.",
  "err.cannot_modify_self": "You cannot change your own role or status", "err.last_admin": "At least one active administrator must remain",
  "err.listing_suspended": "This listing was suspended by an administrator and cannot be edited", "err.quantity_exceeds_available": "Requested quantity exceeds the quantity available",
  "err.invalid_cooperative_code": "No cooperative matches this code", "err.already_member": "You have already authorised this cooperative",
  "err.harvest_before_planting": "Harvest date cannot be before the planting date", "err.crop_not_on_farm": "The selected crop record does not belong to this farm",
  "err.error": "Request failed. Please try again.",

  // ---- auth
  "auth.login": "Log in", "auth.register": "Register", "auth.logout": "Log out", "auth.login_title": "Welcome back", "auth.login_subtitle": "Sign in to your MboaAgri account.",
  "auth.register_title": "Create your account", "auth.register_subtitle": "Choose your role and join MboaAgri.", "auth.choose_role": "I am joining as",
  "auth.create_account": "Create account", "auth.have_account": "Already have an account?", "auth.no_account": "New to MboaAgri?",
  "auth.password_hint": "At least 8 characters, with letters and digits", "auth.show_password": "Show password", "auth.hide_password": "Hide password",
  "auth.coop_name": "Cooperative name", "auth.business_name": "Business name (optional)", "auth.company_name": "Company (optional)",
  "auth.admin_note": "Administrator accounts cannot be created here; they are managed securely by the platform team.",

  // ---- landing
  "landing.badge": "Made for Cameroon's agriculture", "landing.hero_title": "Invest, farm and trade smarter with MboaAgri",
  "landing.hero_text": "A Generative AI-powered platform for agricultural investment planning, farm and cooperative management, and a direct marketplace for produce in Cameroon.",
  "landing.cta_register": "Get started free", "landing.join_as": "Join",
  "landing.s1_title": "Investment planning & advisory", "landing.s1_text": "Enter crop, location, land size and budget. MboaAgri calculates indicative costs and an AI assistant drafts budget explanations, risk summaries and procurement checklists.",
  "landing.s2_title": "Farm & cooperative management", "landing.s2_text": "Record farms, crops, activities, harvests and inventory. Cooperatives manage the records farmers authorise them to see.",
  "landing.s3_title": "Produce marketplace", "landing.s3_text": "Farmers and cooperatives list produce; buyers search, filter and send enquiries directly to sellers.",
  "landing.benefits_title": "Why MboaAgri?", "landing.b1_title": "Transparent numbers", "landing.b1_text": "Costs are calculated by the application. AI only explains the figures and points out missing information.",
  "landing.b2_title": "Private and secure", "landing.b2_text": "Role-based access keeps every user's records private. Administrator access is tightly controlled.",
  "landing.b3_title": "English and French", "landing.b3_text": "Switch between English and French at any time across the whole platform.",
  "landing.b4_title": "Built for every actor", "landing.b4_text": "Investors, farmers, cooperatives and buyers each get a dashboard designed for their work.",
  "landing.how_title": "How it works", "landing.step1_title": "Create your account", "landing.step1_text": "Register as an investor, farmer, cooperative or buyer in a minute.",
  "landing.step2_title": "Use your dashboard", "landing.step2_text": "Plan investments, record farm activity or browse produce from your personalised dashboard.",
  "landing.step3_title": "Connect and grow", "landing.step3_text": "List produce, receive buyer enquiries and make better-informed decisions.",
  "landing.roles_title": "Choose your role", "landing.roles_text": "One platform, four ways to take part in Cameroon's agricultural value chain.",
  "landing.final_title": "Ready to grow with MboaAgri?", "landing.final_text": "Create a free account and start planning, managing and trading today.",
  "landing.footer": "Agricultural investment, farm management and marketplace for Cameroon.",

  // ---- overview
  "overview.welcome": "Welcome, {name}", "overview.farmer_subtitle": "Here is a summary of your farm records and marketplace activity.",
  "overview.coop_subtitle": "Here is a summary of the farm records you manage and your marketplace activity.", "overview.investor_subtitle": "Plan agricultural investments and keep your plans in one place.",
  "overview.buyer_subtitle": "Find produce from farmers and cooperatives across Cameroon.", "overview.admin_subtitle": "Platform overview and administration.",
  "overview.growing_crops": "Growing crops", "overview.planned_activities": "Planned activities", "overview.overdue": "Overdue activities", "overview.active_listings": "Active listings",
  "overview.new_enquiries": "New enquiries", "overview.members": "Members", "overview.hectares": "Hectares", "overview.get_started": "Get started",
  "overview.get_started_text": "Register your first farm to start recording crops, activities and inventory.", "overview.total_budget": "Total budget planned",
  "overview.crops_planned": "Crops planned", "overview.my_enquiries": "My enquiries", "overview.open_enquiries": "Open enquiries", "overview.responded": "Responses received",

  // ---- farms / crops / activities / inventory / listings
  "farms.add": "Add farm", "farms.subtitle": "Register and manage the farms you are authorised to manage.", "farms.empty": "No farms yet",
  "farms.empty_hint": "Add your first farm to begin tracking crops and activities.", "farms.delete_confirm": "Deleting a farm also deletes its crops, activities, inventory and listings. Continue?",
  "crops.add": "Add crop record", "crops.subtitle": "Track what is planted, when, and the harvest results.", "crops.empty": "No crop records yet", "crops.empty_hint": "Add a crop record for one of your farms.",
  "activities.add": "Add activity", "activities.subtitle": "Land preparation, planting, weeding, harvesting and more.", "activities.empty": "No activities yet",
  "activities.empty_hint": "Record or schedule your first farm activity.", "activities.mark_done": "Mark done", "activities.overdue": "Overdue",
  "activities.crop_hint": "Optional. Link the activity to a crop record on the same farm.", "activities.harvest_hint": "A completed harvest also updates the linked crop record.",
  "inventory.add": "Add item", "inventory.subtitle": "Keep track of farm inputs (seed, fertiliser…) and stored produce.", "inventory.empty": "No inventory items yet",
  "inventory.empty_hint": "Add inputs or produce you hold on your farms.", "inventory.name_placeholder": "e.g. NPK fertiliser, dry beans", "inventory.out_of_stock": "Out of stock",
  "listings.add": "Create listing", "listings.subtitle": "Offer produce to buyers on the marketplace.", "listings.empty": "No listings yet", "listings.empty_hint": "Create a listing so buyers can find your produce.",
  "listings.price_hint": "Your own asking price. MboaAgri does not provide or guarantee market prices.", "listings.status_hint": "Only Active listings are visible to buyers.",

  // ---- producer enquiries
  "enquiries.producer_subtitle": "Enquiries buyers have sent about your listings.", "enquiries.empty_producer": "No enquiries yet", "enquiries.empty_producer_hint": "Enquiries appear here when buyers contact you about a listing.",
  "enquiries.buyer": "Buyer", "enquiries.respond": "Respond", "enquiries.send_response": "Send response", "enquiries.close": "Close enquiry", "enquiries.reopen": "Reopen",
  "enquiries.your_response": "Your response",

  // ---- AI summary
  "ai.summary_subtitle": "An AI-assisted summary of your authorised farm activity and inventory records.", "ai.summary_blurb": "Get a short summary of your farm records and a list of points needing attention.",
  "ai.generate": "Generate summary", "ai.all_farms": "All my farms", "ai.summary_title": "Records summary", "ai.highlights": "Highlights", "ai.attention": "Needs attention",
  "ai.generated_by": "Drafted by: {provider}",

  // ---- cooperatives
  "coop.code_title": "Your cooperative code", "coop.code_text": "Share this code with farmers. Farmers who enter it authorise your cooperative to manage their farm records.",
  "coop.members_subtitle": "Farmers who have authorised your cooperative.", "coop.no_members": "No members yet", "coop.no_members_hint": "Share your cooperative code with farmers so they can join.",
  "coop.joined": "Joined", "coop.remove_member": "Remove", "coop.remove_confirm": "This member's farms will no longer be visible to your cooperative. Continue?",
  "farmer_coop.subtitle": "Authorise a cooperative to manage your farm records.", "farmer_coop.blurb": "Join a cooperative with its code so it can help manage your farm records.",
  "farmer_coop.join_title": "Join a cooperative", "farmer_coop.join_text": "Enter the code given by your cooperative. You stay the owner of your records and can withdraw access at any time.",
  "farmer_coop.code": "Cooperative code", "farmer_coop.join": "Authorise cooperative", "farmer_coop.joined": "Cooperative authorised", "farmer_coop.my_coops": "My cooperatives",
  "farmer_coop.none": "You have not authorised any cooperative", "farmer_coop.coop": "Cooperative", "farmer_coop.revoke": "Withdraw access",
  "farmer_coop.revoke_confirm": "The cooperative will no longer see or manage your farm records. Continue?",

  // ---- buyer
  "buyer.how_title": "Find produce and ask sellers directly", "buyer.how_text": "Browse the marketplace, open a listing for details and send an enquiry. The seller replies to you here. MboaAgri does not handle payments or delivery.",
  "buyer.marketplace_subtitle": "Search and filter produce offered by farmers and cooperatives.", "buyer.search_placeholder": "Search crop, title, place or seller…",
  "buyer.filters": "Filters", "buyer.apply_filters": "Apply filters", "buyer.min_price": "Min price (XAF/kg)", "buyer.max_price": "Max price (XAF/kg)",
  "buyer.min_quantity": "Min quantity (kg)", "buyer.sort": "Sort by", "buyer.no_listings": "No produce found", "buyer.no_listings_hint": "Try changing or clearing your filters.",
  "buyer.results_count": "{count} listing(s) found", "buyer.asking_price": "Seller's asking price", "buyer.available": "Available", "buyer.view_details": "View details",
  "buyer.seller": "Seller", "buyer.price_note": "Prices are set by sellers and are not market prices. Agree price, payment and delivery directly with the seller.",
  "buyer.enquiry_title": "Send an enquiry", "buyer.message_placeholder": "Ask about quality, delivery, price…", "buyer.send_enquiry": "Send enquiry", "buyer.enquiry_sent": "Enquiry sent to the seller",
  "buyer.enquiries_subtitle": "Your enquiry history and seller responses.", "buyer.no_enquiries": "No enquiries yet", "buyer.no_enquiries_hint": "Open a listing in the marketplace to send your first enquiry.",
  "buyer.seller_response": "Seller's response",

  // ---- investor
  "investor.how_title": "How investment planning works", "investor.step1": "Enter the crop, location, land size and your available budget.",
  "investor.step2": "MboaAgri calculates indicative costs; AI drafts explanations, risks and a procurement checklist.", "investor.step3": "Review, save and update your plans whenever your assumptions change.",
  "plan.form_subtitle": "Fill in what you know. Costs are calculated by the application; missing information is flagged, never invented.", "plan.edit_title": "Edit investment plan",
  "plan.title_label": "Plan title", "plan.title_hint": "Optional. A title is generated if left empty.", "plan.land_size": "Land size (ha)", "plan.budget_xaf": "Available budget (XAF)",
  "plan.planting_month": "Planned planting month", "plan.irrigation": "Irrigation available?", "plan.land_tenure": "Land tenure", "plan.soil_tested": "Soil tested?",
  "plan.has_buyer": "Buyer or market identified?", "plan.expected_price": "Expected selling price (XAF/kg)", "plan.expected_price_hint": "Optional. Your own assumption, used only to compute a break-even volume.",
  "plan.generate": "Calculate & generate AI draft", "plan.save": "Save plan", "plan.update": "Update plan", "plan.saved": "Investment plan saved",
  "plan.stale": "You changed the inputs. Generate the draft again to refresh the figures before relying on them. Saving always recalculates.",
  "plan.indicative_title": "Indicative estimate.", "plan.indicative_text": "Figures use planning assumptions, not market prices or guaranteed yields or profits. Validate costs with local suppliers before investing.",
  "plan.ai_language_note": "This draft was written in {lang}. Use “Regenerate AI draft” to produce it in your current language.",
  "plan.total_cost": "Total indicative cost", "plan.budget": "Budget", "plan.surplus": "Budget surplus", "plan.shortfall": "Budget shortfall", "plan.cost_per_ha": "Cost per hectare",
  "plan.overview": "Plan overview", "plan.cost_breakdown": "Cost breakdown (XAF)", "plan.calculated_by_app": "Calculated by the application", "plan.category": "Category",
  "plan.per_ha": "Per ha", "plan.total": "Total", "plan.share": "Share", "plan.subtotal": "Subtotal", "plan.contingency": "Contingency ({pct}%)",
  "plan.remote_note": "Transport and post-harvest costs include an adjustment for remote regions.", "plan.affordable_area": "With this budget, about {ha} ha could be covered at the calculated cost per hectare.",
  "plan.break_even": "Break-even: at your own selling price of {price}/kg, about {kg} kg ({kgha} kg/ha) would need to be sold to cover costs. This is not a yield forecast.",
  "plan.budget_explanation": "Budget explanation", "plan.risk_summary": "Risk summary", "plan.procurement": "Procurement checklist", "plan.missing_info": "Missing information",
  "plan.missing_info_hint": "Providing this information would make the plan more reliable.", "plan.regenerate": "Regenerate AI draft", "plan.back_to_plans": "Back to plans",
  "plan.list_subtitle": "Your saved investment plans.", "plan.empty": "No investment plans yet", "plan.empty_hint": "Create your first plan to see calculated costs and an AI-drafted guide.",
  "plan.budget_status": "Budget status", "plan.status_sufficient": "Sufficient", "plan.status_shortfall": "Shortfall", "plan.delete_confirm": "Delete this investment plan permanently?",

  // ---- admin
  "admin.users_subtitle": "Manage accounts, roles and account status.", "admin.search_users": "Search name, email or organisation", "admin.all_roles": "All roles",
  "admin.create_user": "Create user", "admin.suspend": "Suspend", "admin.activate": "Activate", "admin.suspend_confirm": "Suspend {name}? They will no longer be able to sign in or use the platform.",
  "admin.suspended": "Suspended users", "admin.users_by_role": "Users by role", "admin.joined": "Joined", "admin.listings_active": "Listings ({n} active)",
  "admin.admin_warning": "Administrators have full management access. Create administrator accounts only for trusted staff.", "admin.records_subtitle": "View and manage authorised platform records.",
  "admin.rec_farms": "Farms", "admin.rec_listings": "Listings", "admin.rec_enquiries": "Enquiries", "admin.rec_plans": "Investment plans",
  "admin.plans_privacy": "Investment plans are shown as summaries only. Detailed plan content remains private to the investor.",
  "admin.delete_record_confirm": "Delete this record and everything attached to it? This cannot be undone.", "admin.investor": "Investor",

  // ---- account
  "account.profile": "Profile", "account.language": "Interface language", "account.change_password": "Change password", "account.current_password": "Current password",
  "account.new_password": "New password", "account.confirm_password": "Confirm password", "account.password_changed": "Password updated",
} as const;

export type TranslationKey = keyof typeof en;

export const fr: Record<TranslationKey, string> = {
  // ---- common
  "common.actions": "Actions", "common.all": "Tous", "common.all_statuses": "Tous les statuts", "common.back_home": "Retour à l'accueil",
  "common.cancel": "Annuler", "common.close": "Fermer", "common.confirm": "Confirmer", "common.copied": "Copié dans le presse-papiers",
  "common.copy": "Copier", "common.delete": "Supprimer", "common.delete_confirm": "Voulez-vous vraiment supprimer cet enregistrement ? Cette action est irréversible.",
  "common.deleted": "Suppression effectuée", "common.edit": "Modifier", "common.language": "Langue", "common.loading": "Chargement…",
  "common.need_farm": "Enregistrez d'abord au moins une exploitation (menu Exploitations) avant d'ajouter des données ici.", "common.no_results": "Aucun résultat",
  "common.reset": "Réinitialiser", "common.save": "Enregistrer", "common.saved": "Enregistré avec succès", "common.search": "Rechercher", "common.select": "Sélectionner…",
  "common.skip_to_content": "Aller au contenu", "common.updated": "Mis à jour", "common.view": "Voir", "common.you": "Vous",

  // ---- navigation
  "nav.main": "Navigation principale", "nav.menu": "Ouvrir le menu", "nav.overview": "Vue d'ensemble", "nav.account": "Mon compte",
  "nav.plan_new": "Nouveau plan d'investissement", "nav.plans": "Mes plans d'investissement", "nav.farms": "Exploitations", "nav.crops": "Cultures",
  "nav.activities": "Activités agricoles", "nav.inventory": "Inventaire", "nav.listings": "Annonces de produits", "nav.enquiries": "Demandes d'acheteurs",
  "nav.ai_summary": "Résumé IA de l'exploitation", "nav.cooperatives": "Coopératives", "nav.members": "Membres", "nav.marketplace": "Marché",
  "nav.my_enquiries": "Mes demandes", "nav.users": "Utilisateurs", "nav.records": "Données de la plateforme",

  // ---- roles
  "role.INVESTOR": "Investisseur", "role.FARMER": "Agriculteur", "role.COOPERATIVE": "Coopérative", "role.BUYER": "Acheteur", "role.ADMIN": "Administrateur",
  "role_desc.INVESTOR": "Planifiez vos investissements agricoles avec des budgets calculés et des conseils rédigés par l'IA.",
  "role_desc.FARMER": "Gérez vos exploitations, cultures, activités et stocks, et vendez vos produits.",
  "role_desc.COOPERATIVE": "Gérez les données des exploitations de vos membres autorisés et proposez des produits ensemble.",
  "role_desc.BUYER": "Parcourez les annonces, filtrez par culture et région, et envoyez des demandes.",
  "role_desc.ADMIN": "Gérez les comptes, les rôles et les données de la plateforme.",

  // ---- statuses / enums
  "status.ACTIVE": "Actif", "status.SUSPENDED": "Suspendu", "status.PLANNED": "Prévu", "status.GROWING": "En croissance", "status.HARVESTED": "Récolté",
  "status.DONE": "Terminé", "status.DRAFT": "Brouillon", "status.CLOSED": "Clôturé", "status.NEW": "Nouveau", "status.RESPONDED": "Répondu", "status.SAVED": "Enregistré",
  "activity.LAND_PREPARATION": "Préparation du terrain", "activity.PLANTING": "Semis / plantation", "activity.WEEDING": "Désherbage", "activity.HARVESTING": "Récolte", "activity.OTHER": "Autre",
  "inventory.INPUT": "Intrant", "inventory.PRODUCE": "Produit",
  "unit.kg": "kg", "unit.g": "g", "unit.bags": "sacs", "unit.litres": "litres", "unit.units": "unités", "unit.plants": "plants",
  "choice.yes": "Oui", "choice.no": "Non", "choice.unknown": "Je ne sais pas",
  "tenure.owned": "Propriétaire", "tenure.leased": "Location", "tenure.unknown": "Je ne sais pas",
  "sort.newest": "Plus récentes d'abord", "sort.price_asc": "Prix croissant", "sort.price_desc": "Prix décroissant", "sort.quantity_desc": "Plus grande quantité",

  // ---- crops / regions / months / cost categories
  "crop.maize": "Maïs", "crop.beans": "Haricots", "crop.tomatoes": "Tomates", "crop.cassava": "Manioc", "crop.plantain": "Plantain",
  "crop.groundnuts": "Arachides", "crop.cocoa": "Cacao", "crop.coffee": "Café", "crop.yams": "Ignames", "crop.rice": "Riz", "crop.other": "Autre",
  "region.Adamawa": "Adamaoua", "region.Centre": "Centre", "region.East": "Est", "region.Far North": "Extrême-Nord", "region.Littoral": "Littoral",
  "region.North": "Nord", "region.Northwest": "Nord-Ouest", "region.West": "Ouest", "region.South": "Sud", "region.Southwest": "Sud-Ouest",
  "month.1": "Janvier", "month.2": "Février", "month.3": "Mars", "month.4": "Avril", "month.5": "Mai", "month.6": "Juin",
  "month.7": "Juillet", "month.8": "Août", "month.9": "Septembre", "month.10": "Octobre", "month.11": "Novembre", "month.12": "Décembre",
  "cat.land_preparation": "Préparation du terrain", "cat.seeds": "Semences / plants", "cat.fertiliser": "Engrais", "cat.crop_protection": "Protection des cultures",
  "cat.labour": "Main-d'œuvre", "cat.irrigation_water": "Irrigation / eau", "cat.transport_post_harvest": "Transport et post-récolte", "cat.packaging_storage": "Emballage et stockage",

  // ---- form fields
  "field.activity_type": "Type d'activité", "field.actual_harvest": "Date de récolte réelle", "field.area_ha": "Superficie (ha)", "field.asking_price": "Prix demandé (XAF/kg)",
  "field.available_from": "Disponible à partir du", "field.contact": "Contact", "field.cost_xaf": "Coût (XAF)", "field.crop": "Culture", "field.crop_other": "Nom de la culture",
  "field.crop_record": "Fiche culture", "field.date": "Date", "field.description": "Description", "field.email": "E-mail", "field.expected_harvest": "Récolte prévue",
  "field.farm": "Exploitation", "field.farm_name": "Nom de l'exploitation", "field.full_name": "Nom complet", "field.harvest_qty": "Quantité récoltée (kg)", "field.item_name": "Nom de l'article",
  "field.item_type": "Type", "field.listing_title": "Titre de l'annonce", "field.locality": "Localité / village", "field.message": "Message", "field.notes": "Notes",
  "field.organisation": "Organisation", "field.owner": "Propriétaire", "field.password": "Mot de passe", "field.phone": "Téléphone", "field.planting_date": "Date de semis",
  "field.quality_notes": "Notes de qualité", "field.quantity": "Quantité", "field.quantity_kg": "Quantité (kg)", "field.region": "Région", "field.role": "Rôle",
  "field.size_ha": "Taille (ha)", "field.soil_type": "Type de sol", "field.status": "Statut", "field.unit": "Unité", "field.updated": "Mis à jour", "field.variety": "Variété",
  "field.water_source": "Source d'eau",

  // ---- errors
  "err.generic": "Une erreur est survenue. Veuillez réessayer.", "err.required": "Ce champ est obligatoire", "err.invalid_email": "Saisissez une adresse e-mail valide",
  "err.invalid_field": "Valeur invalide", "err.invalid_number": "Saisissez un nombre valide", "err.invalid_phone": "Saisissez un numéro de téléphone valide",
  "err.invalid_quantity": "Saisissez une quantité supérieure à zéro", "err.min_value": "La valeur doit être au moins {min}", "err.positive_number": "Saisissez un nombre supérieur à zéro",
  "err.password_mismatch": "Les mots de passe ne correspondent pas", "err.weak_password": "Utilisez au moins 8 caractères avec des lettres et des chiffres",
  "err.validation_error": "Veuillez vérifier les champs du formulaire et réessayer", "err.not_authenticated": "Veuillez vous connecter pour continuer", "err.invalid_token": "Votre session a expiré. Veuillez vous reconnecter.",
  "err.account_suspended": "Ce compte est suspendu. Veuillez contacter un administrateur.", "err.forbidden_role": "Votre rôle ne permet pas cette action", "err.forbidden": "Vous n'avez pas l'autorisation d'effectuer cette action",
  "err.not_found": "Enregistrement introuvable", "err.invalid_credentials": "E-mail ou mot de passe incorrect", "err.email_taken": "Un compte avec cet e-mail existe déjà",
  "err.wrong_password": "Le mot de passe actuel est incorrect", "err.too_many_attempts": "Trop de tentatives échouées. Patientez quelques minutes puis réessayez.",
  "err.network_error": "Impossible de joindre le serveur. Vérifiez votre connexion et que le serveur est démarré.", "err.server_error": "Erreur du serveur. Veuillez réessayer plus tard.",
  "err.cannot_modify_self": "Vous ne pouvez pas modifier votre propre rôle ou statut", "err.last_admin": "Au moins un administrateur actif doit rester",
  "err.listing_suspended": "Cette annonce a été suspendue par un administrateur et ne peut pas être modifiée", "err.quantity_exceeds_available": "La quantité demandée dépasse la quantité disponible",
  "err.invalid_cooperative_code": "Aucune coopérative ne correspond à ce code", "err.already_member": "Vous avez déjà autorisé cette coopérative",
  "err.harvest_before_planting": "La date de récolte ne peut pas précéder la date de semis", "err.crop_not_on_farm": "La fiche culture sélectionnée n'appartient pas à cette exploitation",
  "err.error": "La requête a échoué. Veuillez réessayer.",

  // ---- auth
  "auth.login": "Se connecter", "auth.register": "S'inscrire", "auth.logout": "Se déconnecter", "auth.login_title": "Bon retour", "auth.login_subtitle": "Connectez-vous à votre compte MboaAgri.",
  "auth.register_title": "Créez votre compte", "auth.register_subtitle": "Choisissez votre rôle et rejoignez MboaAgri.", "auth.choose_role": "Je rejoins en tant que",
  "auth.create_account": "Créer le compte", "auth.have_account": "Vous avez déjà un compte ?", "auth.no_account": "Nouveau sur MboaAgri ?",
  "auth.password_hint": "Au moins 8 caractères, avec des lettres et des chiffres", "auth.show_password": "Afficher le mot de passe", "auth.hide_password": "Masquer le mot de passe",
  "auth.coop_name": "Nom de la coopérative", "auth.business_name": "Nom de l'entreprise (facultatif)", "auth.company_name": "Société (facultatif)",
  "auth.admin_note": "Les comptes administrateur ne peuvent pas être créés ici ; ils sont gérés de façon sécurisée par l'équipe de la plateforme.",

  // ---- landing
  "landing.badge": "Conçu pour l'agriculture camerounaise", "landing.hero_title": "Investissez, cultivez et vendez plus intelligemment avec MboaAgri",
  "landing.hero_text": "Une plateforme propulsée par l'IA générative pour planifier vos investissements agricoles, gérer exploitations et coopératives, et vendre vos produits directement au Cameroun.",
  "landing.cta_register": "Commencer gratuitement", "landing.join_as": "Rejoindre",
  "landing.s1_title": "Planification et conseil en investissement", "landing.s1_text": "Indiquez la culture, le lieu, la superficie et votre budget. MboaAgri calcule des coûts indicatifs et un assistant IA rédige explications budgétaires, synthèses des risques et listes d'achats.",
  "landing.s2_title": "Gestion des exploitations et coopératives", "landing.s2_text": "Enregistrez exploitations, cultures, activités, récoltes et stocks. Les coopératives gèrent les données que les agriculteurs les autorisent à consulter.",
  "landing.s3_title": "Marché des produits agricoles", "landing.s3_text": "Agriculteurs et coopératives publient leurs produits ; les acheteurs recherchent, filtrent et envoient des demandes directement aux vendeurs.",
  "landing.benefits_title": "Pourquoi MboaAgri ?", "landing.b1_title": "Des chiffres transparents", "landing.b1_text": "Les coûts sont calculés par l'application. L'IA se contente d'expliquer les chiffres et de signaler les informations manquantes.",
  "landing.b2_title": "Privé et sécurisé", "landing.b2_text": "L'accès par rôle protège les données de chaque utilisateur. L'accès administrateur est strictement contrôlé.",
  "landing.b3_title": "Français et anglais", "landing.b3_text": "Passez du français à l'anglais à tout moment sur l'ensemble de la plateforme.",
  "landing.b4_title": "Pour chaque acteur", "landing.b4_text": "Investisseurs, agriculteurs, coopératives et acheteurs disposent chacun d'un tableau de bord adapté à leur travail.",
  "landing.how_title": "Comment ça marche", "landing.step1_title": "Créez votre compte", "landing.step1_text": "Inscrivez-vous comme investisseur, agriculteur, coopérative ou acheteur en une minute.",
  "landing.step2_title": "Utilisez votre tableau de bord", "landing.step2_text": "Planifiez vos investissements, suivez l'activité agricole ou parcourez les produits depuis votre tableau de bord personnalisé.",
  "landing.step3_title": "Connectez-vous et progressez", "landing.step3_text": "Publiez vos produits, recevez les demandes d'acheteurs et prenez de meilleures décisions.",
  "landing.roles_title": "Choisissez votre rôle", "landing.roles_text": "Une seule plateforme, quatre façons de participer à la chaîne de valeur agricole du Cameroun.",
  "landing.final_title": "Prêt à progresser avec MboaAgri ?", "landing.final_text": "Créez un compte gratuit et commencez dès aujourd'hui à planifier, gérer et vendre.",
  "landing.footer": "Investissement agricole, gestion d'exploitations et marché pour le Cameroun.",

  // ---- overview
  "overview.welcome": "Bienvenue, {name}", "overview.farmer_subtitle": "Voici un résumé de vos données d'exploitation et de votre activité sur le marché.",
  "overview.coop_subtitle": "Voici un résumé des données d'exploitation que vous gérez et de votre activité sur le marché.", "overview.investor_subtitle": "Planifiez vos investissements agricoles et gardez vos plans au même endroit.",
  "overview.buyer_subtitle": "Trouvez des produits d'agriculteurs et de coopératives de tout le Cameroun.", "overview.admin_subtitle": "Vue d'ensemble et administration de la plateforme.",
  "overview.growing_crops": "Cultures en croissance", "overview.planned_activities": "Activités prévues", "overview.overdue": "Activités en retard", "overview.active_listings": "Annonces actives",
  "overview.new_enquiries": "Nouvelles demandes", "overview.members": "Membres", "overview.hectares": "Hectares", "overview.get_started": "Pour commencer",
  "overview.get_started_text": "Enregistrez votre première exploitation pour suivre cultures, activités et stocks.", "overview.total_budget": "Budget total planifié",
  "overview.crops_planned": "Cultures planifiées", "overview.my_enquiries": "Mes demandes", "overview.open_enquiries": "Demandes en cours", "overview.responded": "Réponses reçues",

  // ---- farms / crops / activities / inventory / listings
  "farms.add": "Ajouter une exploitation", "farms.subtitle": "Enregistrez et gérez les exploitations que vous êtes autorisé à gérer.", "farms.empty": "Aucune exploitation pour le moment",
  "farms.empty_hint": "Ajoutez votre première exploitation pour suivre cultures et activités.", "farms.delete_confirm": "Supprimer une exploitation supprime aussi ses cultures, activités, stocks et annonces. Continuer ?",
  "crops.add": "Ajouter une fiche culture", "crops.subtitle": "Suivez ce qui est planté, quand, et les résultats de récolte.", "crops.empty": "Aucune fiche culture", "crops.empty_hint": "Ajoutez une fiche culture pour l'une de vos exploitations.",
  "activities.add": "Ajouter une activité", "activities.subtitle": "Préparation du terrain, semis, désherbage, récolte et plus.", "activities.empty": "Aucune activité pour le moment",
  "activities.empty_hint": "Enregistrez ou planifiez votre première activité agricole.", "activities.mark_done": "Marquer terminé", "activities.overdue": "En retard",
  "activities.crop_hint": "Facultatif. Reliez l'activité à une fiche culture de la même exploitation.", "activities.harvest_hint": "Une récolte terminée met aussi à jour la fiche culture liée.",
  "inventory.add": "Ajouter un article", "inventory.subtitle": "Suivez les intrants (semences, engrais…) et les produits stockés.", "inventory.empty": "Aucun article en stock",
  "inventory.empty_hint": "Ajoutez les intrants ou produits que vous détenez sur vos exploitations.", "inventory.name_placeholder": "ex. engrais NPK, haricots secs", "inventory.out_of_stock": "Rupture de stock",
  "listings.add": "Créer une annonce", "listings.subtitle": "Proposez vos produits aux acheteurs sur le marché.", "listings.empty": "Aucune annonce pour le moment", "listings.empty_hint": "Créez une annonce pour que les acheteurs trouvent vos produits.",
  "listings.price_hint": "Votre propre prix demandé. MboaAgri ne fournit ni ne garantit de prix de marché.", "listings.status_hint": "Seules les annonces actives sont visibles par les acheteurs.",

  // ---- producer enquiries
  "enquiries.producer_subtitle": "Demandes envoyées par les acheteurs au sujet de vos annonces.", "enquiries.empty_producer": "Aucune demande pour le moment", "enquiries.empty_producer_hint": "Les demandes apparaissent ici lorsque des acheteurs vous contactent au sujet d'une annonce.",
  "enquiries.buyer": "Acheteur", "enquiries.respond": "Répondre", "enquiries.send_response": "Envoyer la réponse", "enquiries.close": "Clôturer la demande", "enquiries.reopen": "Rouvrir",
  "enquiries.your_response": "Votre réponse",

  // ---- AI summary
  "ai.summary_subtitle": "Un résumé assisté par IA de vos activités agricoles et stocks autorisés.", "ai.summary_blurb": "Obtenez un court résumé de vos données d'exploitation et la liste des points à surveiller.",
  "ai.generate": "Générer le résumé", "ai.all_farms": "Toutes mes exploitations", "ai.summary_title": "Résumé des données", "ai.highlights": "Points clés", "ai.attention": "À surveiller",
  "ai.generated_by": "Rédigé par : {provider}",

  // ---- cooperatives
  "coop.code_title": "Votre code de coopérative", "coop.code_text": "Partagez ce code avec les agriculteurs. Ceux qui le saisissent autorisent votre coopérative à gérer les données de leurs exploitations.",
  "coop.members_subtitle": "Agriculteurs ayant autorisé votre coopérative.", "coop.no_members": "Aucun membre pour le moment", "coop.no_members_hint": "Partagez votre code de coopérative avec les agriculteurs pour qu'ils vous rejoignent.",
  "coop.joined": "Adhésion", "coop.remove_member": "Retirer", "coop.remove_confirm": "Les exploitations de ce membre ne seront plus visibles par votre coopérative. Continuer ?",
  "farmer_coop.subtitle": "Autorisez une coopérative à gérer les données de vos exploitations.", "farmer_coop.blurb": "Rejoignez une coopérative avec son code pour qu'elle vous aide à gérer vos données d'exploitation.",
  "farmer_coop.join_title": "Rejoindre une coopérative", "farmer_coop.join_text": "Saisissez le code fourni par votre coopérative. Vous restez propriétaire de vos données et pouvez retirer l'accès à tout moment.",
  "farmer_coop.code": "Code de la coopérative", "farmer_coop.join": "Autoriser la coopérative", "farmer_coop.joined": "Coopérative autorisée", "farmer_coop.my_coops": "Mes coopératives",
  "farmer_coop.none": "Vous n'avez autorisé aucune coopérative", "farmer_coop.coop": "Coopérative", "farmer_coop.revoke": "Retirer l'accès",
  "farmer_coop.revoke_confirm": "La coopérative ne verra et ne gérera plus vos données d'exploitation. Continuer ?",

  // ---- buyer
  "buyer.how_title": "Trouvez des produits et contactez directement les vendeurs", "buyer.how_text": "Parcourez le marché, ouvrez une annonce pour les détails et envoyez une demande. Le vendeur vous répond ici. MboaAgri ne gère ni les paiements ni la livraison.",
  "buyer.marketplace_subtitle": "Recherchez et filtrez les produits proposés par les agriculteurs et les coopératives.", "buyer.search_placeholder": "Rechercher culture, titre, lieu ou vendeur…",
  "buyer.filters": "Filtres", "buyer.apply_filters": "Appliquer les filtres", "buyer.min_price": "Prix min (XAF/kg)", "buyer.max_price": "Prix max (XAF/kg)",
  "buyer.min_quantity": "Quantité min (kg)", "buyer.sort": "Trier par", "buyer.no_listings": "Aucun produit trouvé", "buyer.no_listings_hint": "Essayez de modifier ou d'effacer vos filtres.",
  "buyer.results_count": "{count} annonce(s) trouvée(s)", "buyer.asking_price": "Prix demandé par le vendeur", "buyer.available": "Disponible", "buyer.view_details": "Voir les détails",
  "buyer.seller": "Vendeur", "buyer.price_note": "Les prix sont fixés par les vendeurs et ne sont pas des prix de marché. Convenez du prix, du paiement et de la livraison directement avec le vendeur.",
  "buyer.enquiry_title": "Envoyer une demande", "buyer.message_placeholder": "Posez vos questions sur la qualité, la livraison, le prix…", "buyer.send_enquiry": "Envoyer la demande", "buyer.enquiry_sent": "Demande envoyée au vendeur",
  "buyer.enquiries_subtitle": "L'historique de vos demandes et les réponses des vendeurs.", "buyer.no_enquiries": "Aucune demande pour le moment", "buyer.no_enquiries_hint": "Ouvrez une annonce sur le marché pour envoyer votre première demande.",
  "buyer.seller_response": "Réponse du vendeur",

  // ---- investor
  "investor.how_title": "Comment fonctionne la planification d'investissement", "investor.step1": "Indiquez la culture, le lieu, la superficie et votre budget disponible.",
  "investor.step2": "MboaAgri calcule des coûts indicatifs ; l'IA rédige explications, risques et liste d'achats.", "investor.step3": "Relisez, enregistrez et mettez à jour vos plans quand vos hypothèses changent.",
  "plan.form_subtitle": "Renseignez ce que vous savez. Les coûts sont calculés par l'application ; les informations manquantes sont signalées, jamais inventées.", "plan.edit_title": "Modifier le plan d'investissement",
  "plan.title_label": "Titre du plan", "plan.title_hint": "Facultatif. Un titre est généré s'il est laissé vide.", "plan.land_size": "Superficie du terrain (ha)", "plan.budget_xaf": "Budget disponible (XAF)",
  "plan.planting_month": "Mois de semis prévu", "plan.irrigation": "Irrigation disponible ?", "plan.land_tenure": "Statut foncier", "plan.soil_tested": "Sol analysé ?",
  "plan.has_buyer": "Acheteur ou marché identifié ?", "plan.expected_price": "Prix de vente prévu (XAF/kg)", "plan.expected_price_hint": "Facultatif. Votre propre hypothèse, utilisée uniquement pour calculer un volume d'équilibre.",
  "plan.generate": "Calculer et générer le brouillon IA", "plan.save": "Enregistrer le plan", "plan.update": "Mettre à jour le plan", "plan.saved": "Plan d'investissement enregistré",
  "plan.stale": "Vous avez modifié les données. Régénérez le brouillon pour actualiser les chiffres avant de vous y fier. L'enregistrement recalcule toujours.",
  "plan.indicative_title": "Estimation indicative.", "plan.indicative_text": "Les chiffres reposent sur des hypothèses de planification, pas sur des prix de marché ni des rendements ou profits garantis. Validez les coûts auprès de fournisseurs locaux avant d'investir.",
  "plan.ai_language_note": "Ce brouillon a été rédigé en {lang}. Utilisez « Régénérer le brouillon IA » pour l'obtenir dans votre langue actuelle.",
  "plan.total_cost": "Coût total indicatif", "plan.budget": "Budget", "plan.surplus": "Excédent budgétaire", "plan.shortfall": "Déficit budgétaire", "plan.cost_per_ha": "Coût par hectare",
  "plan.overview": "Aperçu du plan", "plan.cost_breakdown": "Détail des coûts (XAF)", "plan.calculated_by_app": "Calculé par l'application", "plan.category": "Catégorie",
  "plan.per_ha": "Par ha", "plan.total": "Total", "plan.share": "Part", "plan.subtotal": "Sous-total", "plan.contingency": "Imprévus ({pct} %)",
  "plan.remote_note": "Les coûts de transport et de post-récolte incluent un ajustement pour les régions éloignées.", "plan.affordable_area": "Avec ce budget, environ {ha} ha pourraient être couverts au coût par hectare calculé.",
  "plan.break_even": "Seuil d'équilibre : à votre propre prix de vente de {price}/kg, il faudrait vendre environ {kg} kg ({kgha} kg/ha) pour couvrir les coûts. Ce n'est pas une prévision de rendement.",
  "plan.budget_explanation": "Explication du budget", "plan.risk_summary": "Synthèse des risques", "plan.procurement": "Liste d'achats", "plan.missing_info": "Informations manquantes",
  "plan.missing_info_hint": "Fournir ces informations rendrait le plan plus fiable.", "plan.regenerate": "Régénérer le brouillon IA", "plan.back_to_plans": "Retour aux plans",
  "plan.list_subtitle": "Vos plans d'investissement enregistrés.", "plan.empty": "Aucun plan d'investissement", "plan.empty_hint": "Créez votre premier plan pour voir les coûts calculés et un guide rédigé par l'IA.",
  "plan.budget_status": "État du budget", "plan.status_sufficient": "Suffisant", "plan.status_shortfall": "Déficit", "plan.delete_confirm": "Supprimer définitivement ce plan d'investissement ?",

  // ---- admin
  "admin.users_subtitle": "Gérez les comptes, les rôles et le statut des comptes.", "admin.search_users": "Rechercher nom, e-mail ou organisation", "admin.all_roles": "Tous les rôles",
  "admin.create_user": "Créer un utilisateur", "admin.suspend": "Suspendre", "admin.activate": "Activer", "admin.suspend_confirm": "Suspendre {name} ? Cette personne ne pourra plus se connecter ni utiliser la plateforme.",
  "admin.suspended": "Utilisateurs suspendus", "admin.users_by_role": "Utilisateurs par rôle", "admin.joined": "Inscription", "admin.listings_active": "Annonces ({n} actives)",
  "admin.admin_warning": "Les administrateurs ont un accès de gestion complet. Ne créez des comptes administrateur que pour du personnel de confiance.", "admin.records_subtitle": "Consultez et gérez les données autorisées de la plateforme.",
  "admin.rec_farms": "Exploitations", "admin.rec_listings": "Annonces", "admin.rec_enquiries": "Demandes", "admin.rec_plans": "Plans d'investissement",
  "admin.plans_privacy": "Les plans d'investissement sont affichés sous forme de résumés uniquement. Le contenu détaillé reste privé pour l'investisseur.",
  "admin.delete_record_confirm": "Supprimer cet enregistrement et tout ce qui lui est rattaché ? Cette action est irréversible.", "admin.investor": "Investisseur",

  // ---- account
  "account.profile": "Profil", "account.language": "Langue de l'interface", "account.change_password": "Changer le mot de passe", "account.current_password": "Mot de passe actuel",
  "account.new_password": "Nouveau mot de passe", "account.confirm_password": "Confirmer le mot de passe", "account.password_changed": "Mot de passe mis à jour",
};

const DICTS: Record<Language, Record<string, string>> = { en, fr };

export function hasKey(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(en, key);
}

export function translate(lang: Language, key: string, params?: Record<string, string | number>): string {
  const raw = DICTS[lang]?.[key] ?? en[key as TranslationKey] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}
