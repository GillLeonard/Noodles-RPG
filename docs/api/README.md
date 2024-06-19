# Noodles RPG API Documentation

## Overview

The Noodles RPG API provides a comprehensive set of endpoints for managing a blockchain-based RPG game with NFT assets, token economy, and social features.

## Base URL

```
http://localhost:3000/api
```

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## API Endpoints

### Characters

Manage player characters and their attributes.

- `POST /characters` - Create a new character
- `GET /characters` - Get player's characters
- `GET /characters/:characterId` - Get character details
- `PUT /characters/:characterId/attributes` - Update character attributes
- `POST /characters/:characterId/experience` - Add experience
- `PUT /characters/:characterId/equip` - Equip item
- `PUT /characters/:characterId/unequip` - Unequip item
- `DELETE /characters/:characterId` - Delete character

### NFTs

Manage NFT assets and marketplace operations.

- `GET /nfts` - Get player's NFTs
- `GET /nfts/market` - Get market listings
- `GET /nfts/:nftId` - Get NFT details
- `POST /nfts/mint` - Mint new NFT
- `POST /nfts/:nftId/transfer` - Transfer NFT
- `POST /nfts/:nftId/list` - List NFT on market
- `DELETE /nfts/:nftId/unlist` - Remove from market
- `POST /nfts/:nftId/buy` - Buy NFT
- `POST /nfts/:nftId/enhance` - Enhance NFT
- `POST /nfts/:nftId/repair` - Repair NFT
- `DELETE /nfts/:nftId/burn` - Burn NFT

### Battles

Handle combat and dungeon systems.

- `POST /battles` - Create battle
- `GET /battles` - Get player's battles
- `GET /battles/:battleId` - Get battle details
- `POST /battles/:battleId/join` - Join battle
- `POST /battles/:battleId/start` - Start battle
- `POST /battles/:battleId/action` - Perform battle action
- `POST /battles/:battleId/end` - End battle
- `GET /battles/stats` - Get battle statistics
- `GET /battles/dungeons` - Get available dungeons
- `GET /battles/dungeons/:dungeonId` - Get dungeon details
- `POST /battles/dungeons/:dungeonId/battle` - Create dungeon battle

### Tokens

Manage token economy and staking.

- `GET /tokens` - Get all tokens
- `GET /tokens/:tokenId` - Get token details
- `GET /tokens/:tokenId/balance` - Get player balance
- `GET /tokens/balances/all` - Get all player balances
- `POST /tokens/:tokenId/transfer` - Transfer tokens
- `POST /tokens/:tokenId/stake` - Stake tokens
- `POST /tokens/staking/:stakingId/unstake` - Unstake tokens
- `GET /tokens/:tokenId/staking` - Get staking info
- `GET /tokens/staking/history` - Get staking history
- `GET /tokens/transactions/history` - Get transaction history
- `GET /tokens/:tokenId/stats` - Get token statistics
- `POST /tokens/:tokenId/burn` - Burn tokens
- `GET /tokens/:tokenId/governance` - Get governance info
- `POST /tokens/:tokenId/proposals` - Create proposal
- `POST /tokens/proposals/:proposalId/vote` - Vote on proposal

### Social

Manage guilds and friendships.

- `POST /social/guilds` - Create guild
- `GET /social/guilds` - Get guilds list
- `GET /social/guilds/:guildId` - Get guild details
- `POST /social/guilds/:guildId/join` - Join guild
- `POST /social/guilds/:guildId/leave` - Leave guild
- `POST /social/guilds/:guildId/invite` - Invite to guild
- `POST /social/guilds/:guildId/kick/:playerId` - Kick member
- `PUT /social/guilds/:guildId/settings` - Update guild settings
- `POST /social/friends/request` - Send friend request
- `POST /social/friends/:friendshipId/accept` - Accept friend request
- `POST /social/friends/:friendshipId/decline` - Decline friend request
- `DELETE /social/friends/:playerId` - Remove friend
- `POST /social/friends/:playerId/block` - Block user
- `POST /social/friends/:playerId/unblock` - Unblock user
- `GET /social/friends` - Get friends list
- `GET /social/friends/requests` - Get pending requests
- `GET /social/friends/blocked` - Get blocked users
- `GET /social/players/search` - Search players
- `GET /social/players/recommendations` - Get friend recommendations

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message",
  "details": ["Additional error details"]
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

API endpoints are rate limited to prevent abuse. Rate limits are applied per user and reset every 15 minutes.

## Pagination

List endpoints support pagination using query parameters:

- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

## Examples

### Creating a Character

```bash
curl -X POST http://localhost:3000/api/characters \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyCharacter",
    "class": "warrior"
  }'
```

### Minting an NFT

```bash
curl -X POST http://localhost:3000/api/nfts/mint \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "sword_001",
    "quantity": 1
  }'
```

### Creating a Battle

```bash
curl -X POST http://localhost:3000/api/battles \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{
    "battleType": "pvp",
    "participants": [
      {
        "playerId": "player_id_1",
        "characterId": "character_id_1",
        "team": "red"
      }
    ]
  }'
```

## Support

For API support and questions, please contact the development team or refer to the project documentation.
