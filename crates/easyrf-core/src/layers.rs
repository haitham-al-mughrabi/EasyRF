/// Layer classification + import-direction rules.
/// Mirrors musaned_trainings_automation: Generic -> Pages -> Modules,
/// Calls -> Actions, Tests only use Modules/Actions.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Layer {
    UiGeneric,
    UiPages,
    UiModules,
    ApiCalls,
    ApiActions,
    DbCommands,
    DbActions,
    DbLegacy, // POM/Keywords/DB/__init__.robot placeholder
    Libraries,
    Resources,
    Utilities,
    Tests,
    Unknown,
}

pub fn classify(path: &str) -> Layer {
    let p = path.replace('\\', "/").to_lowercase();
    if p.contains("pom/keywords/ui/generic") {
        Layer::UiGeneric
    } else if p.contains("pom/keywords/ui/pages") {
        Layer::UiPages
    } else if p.contains("pom/keywords/ui/modules") {
        Layer::UiModules
    } else if p.contains("pom/keywords/api/calls") {
        Layer::ApiCalls
    } else if p.contains("pom/keywords/api/actions") {
        Layer::ApiActions
    } else if p.contains("pom/keywords/db") {
        if p.contains("command") {
            Layer::DbCommands
        } else if p.contains("action") {
            Layer::DbActions
        } else {
            Layer::DbLegacy
        }
    } else if p.contains("tests/") || (p.ends_with(".robot") && p.contains("tests")) {
        Layer::Tests
    } else if p.contains("libraries/") {
        Layer::Libraries
    } else if p.contains("resources/") || p.contains("utilities/") {
        if p.contains("utilities/") && !p.contains("resources/") {
            Layer::Utilities
        } else {
            Layer::Resources
        }
    } else if p.ends_with(".robot") {
        Layer::Tests
    } else {
        Layer::Unknown
    }
}

fn import_is(import_path: &str, needle: &str) -> bool {
    import_path.replace('\\', "/").to_lowercase().contains(needle)
}

/// Returns Some(error) when `import_path` is illegal from `parent_file`.
pub fn validate_import(parent_file: &str, import_path: &str) -> Option<String> {
    let parent = classify(parent_file);
    let imp = import_path.replace('\\', "/");
    let low = imp.to_lowercase();

    // Non-root imports are always flagged (auto-fixable).
    if low.starts_with("../") || low.starts_with("./") || low.starts_with("${curdir}") {
        return Some(format!("Import must be root-relative (POM/... Libraries/... Resources/...), got: {import_path}"));
    }

    let is_generic = import_is(&low, "pom/keywords/ui/generic");
    let is_pages = import_is(&low, "pom/keywords/ui/pages");
    let is_modules = import_is(&low, "pom/keywords/ui/modules");
    let is_calls = import_is(&low, "pom/keywords/api/calls");
    let is_actions = import_is(&low, "pom/keywords/api/actions");
    let is_db = import_is(&low, "pom/keywords/db");

    match parent {
        Layer::UiGeneric => {
            if is_pages || is_modules || is_calls || is_actions || is_db {
                Some("Generic (Browser primitives) may import only Libraries/Resources/Utilities".into())
            } else {
                None
            }
        }
        Layer::UiPages => {
            if is_modules || is_calls || is_actions {
                Some("Pages (single-action) must not import Modules/Calls/Actions; use Generic + Locators".into())
            } else {
                None
            }
        }
        Layer::UiModules => {
            if is_generic || is_calls || is_actions {
                Some("Modules must compose Pages (not Generic/Calls/Actions directly)".into())
            } else {
                None
            }
        }
        Layer::ApiCalls => {
            if is_actions || is_modules || is_pages || is_generic {
                Some("API Calls (single-action) may import only Libraries/Resources".into())
            } else {
                None
            }
        }
        Layer::ApiActions => {
            if is_pages || is_generic || is_modules {
                Some("API Actions must compose Calls (not UI layers directly)".into())
            } else {
                None
            }
        }
        Layer::Tests => {
            // Tests compose Modules + API/DB Actions only.
            // Generic / Pages / API Calls / DB Commands are banned; DB Actions allowed.
            // `is_db` alone covers both Commands and Actions, so split explicitly
            // (matching `classify`: command wins when a path contains both).
            let is_db_commands = is_db && import_is(&low, "command");
            let is_db_actions = is_db && !is_db_commands && import_is(&low, "action");
            let is_db_other = is_db && !is_db_commands && !is_db_actions;
            // Narrow exemption: a DB helper whose own path carries setup/teardown
            // (provisioning helpers) is allowed; everything else under DB that
            // is not an Action is banned. Resources/.../Setup|Teardown helpers
            // are not DB paths and were never banned.
            let db_exempt = (is_db_commands || is_db_other)
                && (import_is(&low, "setup") || import_is(&low, "teardown"));
            let banned_db = (is_db_commands || is_db_other) && !db_exempt;
            if is_generic || is_pages || is_calls || banned_db {
                if banned_db {
                    return Some("Tests must use DB Actions, not DB Commands".into());
                }
                return Some("Tests may import only Modules/Actions (+ Libraries/Resources); never Calls/Pages/Generic".into());
            }
            // DB Actions (and Modules/API Actions) fall through to allowed.
            let _ = is_db_actions;
            None
        }
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn modules_must_not_import_generic() {
        let err = validate_import(
            "POM/Keywords/UI/Modules/Login.resource",
            "POM/Keywords/UI/Generic/Clickables.resource",
        );
        assert!(err.is_some());
    }

    #[test]
    fn tests_must_not_import_calls_or_pages() {
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/API/Calls/Shared/Health.resource").is_some());
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/UI/Pages/Shared/Login.resource").is_some());
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/UI/Generic/Clickables.resource").is_some());
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/UI/Modules/Login.resource").is_none());
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/API/Actions/Health.resource").is_none());
    }

    #[test]
    fn tests_db_actions_allowed_commands_banned() {
        // DB Actions compose Commands — Tests may use the Actions layer.
        assert!(validate_import(
            "Tests/Smoke.robot",
            "POM/Keywords/DB/Actions/Order.resource"
        )
        .is_none());
        // DB Commands (single-action) are banned from Tests.
        let err = validate_import(
            "Tests/Smoke.robot",
            "POM/Keywords/DB/Commands/Single.resource",
        );
        assert!(err.is_some(), "DB Commands must be banned from Tests");
        assert!(err.unwrap().contains("DB Actions"));
        // Legacy DB placeholder (neither Commands nor Actions) is also banned.
        assert!(validate_import("Tests/Smoke.robot", "POM/Keywords/DB/__init__.robot").is_some());
        // Resources Setup/Teardown helpers are not DB paths — always allowed.
        assert!(validate_import(
            "Tests/Smoke.robot",
            "Resources/Configurations/Provisioning/Setup/Generic_Setup.resource"
        )
        .is_none());
    }

    #[test]
    fn root_relative_enforced() {
        assert!(validate_import("Tests/Smoke.robot", "../../POM/Keywords/UI/Modules/Login.resource").is_some());
    }
}
