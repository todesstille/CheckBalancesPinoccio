const { TransactionInstruction, PublicKey} = require("@solana/web3.js");

const PROGRAM_ID = new PublicKey("HXQmTh1ukVNuedALMESZ454QHFkCXEB2SwdmNvN6p9kV")

function compareBalance(
  accounts,
  programId = PROGRAM_ID
) {
  const keys = [
    { pubkey: accounts.balance, isSigner: false, isWritable: true },
    { pubkey: accounts.tokenAccount, isSigner: false, isWritable: false }
]
  const data = Buffer.from([1]);
  const ix = new TransactionInstruction({ keys, programId, data })
  return ix
}

function setBalance(
  accounts,
  programId = PROGRAM_ID
) {
  const keys = [
    { pubkey: accounts.balance, isSigner: false, isWritable: true },
    { pubkey: accounts.tokenAccount, isSigner: false, isWritable: false }
]
  const data = Buffer.from([]);
  const ix = new TransactionInstruction({ keys, programId, data })
  return ix
}


module.exports = {
    compareBalance,
    setBalance
}

