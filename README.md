# n8n-nodes-removebg-win

An [n8n](https://n8n.io) community node for [removebg.win](https://removebg.win), a background removal API.

removebg.win is compatible with the remove.bg API, which closed on December 1, 2026. It is an independent service, not affiliated with remove.bg or Canva.

## Install

Self-hosted n8n: **Settings → Community Nodes → Install** and enter `n8n-nodes-removebg-win`.

See the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/) for other install methods.

## Credentials

Create an account at [removebg.win/app](https://removebg.win/app) (10 free credits, no card) and copy your API key. In n8n, add a **removebg.win API** credential and paste the key.

## Operations

**Remove Background**

- Image source: a public URL or a binary file from a previous node.
- Output: a binary file (default) or a hosted URL valid for 24 hours.
- Options: background color, background image URL, crop to subject, crop margin, format (auto, PNG, JPG, WebP) and channels (cutout or alpha mask).

Results are always at the original resolution. One successful image uses one credit; failed calls are free.

**Get Credits**

Returns your remaining credits.

## Links

- [API docs](https://removebg.win/docs)
- [Pricing](https://removebg.win/#pricing)
- Support: support@removebg.win

## License

MIT
