# Noodles RPG

A blockchain-based RPG game that combines traditional role-playing gameplay with Web3 technology, featuring NFT assets, token economy, and play-to-earn mechanics.

## Features

- **Character System**: Create and upgrade characters with blockchain-based progression
- **NFT Assets**: Tradeable equipment, pets, land, and rare items as NFTs
- **Combat System**: PvE dungeons and PvP battles with on-chain results
- **Token Economy**: Dual-token model with utility and governance tokens
- **Social Features**: Guilds, community features, and collaborative gameplay
- **DAO Governance**: Community-driven development and decision making

## Technology Stack

- **Blockchain**: EVM-compatible chains with low gas fees
- **Smart Contracts**: Solidity for NFT minting, trading, and token economy
- **Storage**: IPFS/Arweave for game assets
- **Frontend**: Unity/Unreal Engine for cross-platform support
- **Backend**: Node.js with Express for API services
- **Database**: MongoDB for game data indexing

## Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- MongoDB
- Redis
- Web3 wallet (MetaMask, WalletConnect)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/GillLeonard/Noodles-RPG.git
cd Noodles-RPG
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start the development server:
```bash
npm run dev
```

## Project Structure

```
src/
├── controllers/     # API controllers
├── models/         # Database models
├── services/       # Business logic services
├── contracts/      # Smart contract interfaces
├── middleware/     # Express middleware
├── routes/         # API routes
├── utils/          # Utility functions
└── tests/          # Test files
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Roadmap

- [x] Project initialization
- [ ] Character system implementation
- [ ] NFT asset system
- [ ] Combat and dungeon system
- [ ] Token economy implementation
- [ ] Social and guild features
- [ ] DAO governance system
- [ ] Testing and optimization
- [ ] Documentation completion
