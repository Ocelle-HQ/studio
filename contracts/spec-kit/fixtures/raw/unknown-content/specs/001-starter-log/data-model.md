# Data Model: Sourdough Starter Log

## Starter

- **id**: generated.
- **name**: 1 to 40 characters, unique among active starters.
- **intervalHours**: 4 to 72.
- **retired**: true or false; retired starters are hidden from the list.

## Feeding

- **id**: generated.
- **starterId**: the fed starter.
- **fedAt**: the device time when it was recorded.
- **flourGrams**, **waterGrams**: optional, 0 to 5000.

## Derived: due

A starter is due when the time since its latest feeding exceeds `intervalHours`.
