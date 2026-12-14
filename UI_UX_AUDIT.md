# UI / UX Audit

## Original identity (kept as the foundation)
| Element | Original | Decision |
|---|---|---|
| Theme | Sky-to-sea gradient (`#7dd3fc → #93c5fd`), 3 animated wave layers, drifting clouds | **Kept and refined.** The waves now anchor the bottom of the hero and section dividers, and the clouds stay hero-only |
| Mascot | SVG sail-boat (brown hull, coral `#FF6B6B` sail, yellow `#FFD93D` flag) drifting across | **Kept** as logo mark, loader and hero mascot. The hull colour was moved to a warmer teak |
| Sun | Rotating sun `#FDB813` top-left | **Kept** as a decorative sun, slowed down. It stops under `prefers-reduced-motion` |
| Logo | lucide `Sailboat` + "ROJGAR Boat" | Re-drawn as the brand boat SVG + "ROJGAR **Boat**" wordmark |
| Role colours | Blue = worker, green = employer | **Kept**: ocean blue = *I want work*, sea green = *I need a worker*. Coral and sun are used for primary CTAs and highlights |
| Cards | White/90 glass, `rounded-3xl`, blue border | Kept the rounded glass cards. Heavy `backdrop-blur` was reduced (it is expensive on low-end phones) |
| Navbar | `gray-900` bar | Replaced with a light, sticky "deck" bar that holds the language toggle, plus a **mobile bottom tab bar** |

## Problems found
| Priority | Issue |
|---|---|
| High | Home page cards link straight to protected dashboards, so first-time visitors bounce to a login page |
| High | No way for a visitor to search for a worker. The purpose of the site is unclear without logging in |
| High | Registration forms are long and require GPS, age and gender |
| High | Nav has no mobile layout: links overflow on small screens and there is no hamburger or tab bar |
| Medium | `alert()` used for feedback. No inline status, no loading or empty states on several pages |
| Medium | Inconsistent page shells (some pages use OceanLayout, others plain white) |
| Medium | Every icon bounces forever (`icon-bounce`). Continuous motion without reduced-motion support |
| Medium | Touch targets under 44 px (nav links, bell) |
| Low | `<title>React App</title>`, black theme colour, generic meta description |
| Low | Low-contrast grey text on translucent cards over the moving sky |

## Redesign principles applied
1. **Two doors**: the hero gives *I need a worker* (green) and *I want work* (blue) equal weight, plus a single search box.
2. **Icons first, words second**: every service, status and action has an icon, a short label and a Hindi label.
3. **Three-step worker onboarding**, large 48 px+ controls, numeric keypad for phone/PIN, location by PIN or "use my location".
4. **Motion with purpose**: entrance reveals, card lift on hover, status-pill pulse for live states, boat loader. CSS transform/opacity only, and all of it is disabled under `prefers-reduced-motion`.
5. **Mobile-first**: bottom tab bar on phones, single-column forms, sticky primary action.
6. **Honest UI**: no fake ratings or badges. "New on ROJGAR Boat" replaces an empty star rating.
