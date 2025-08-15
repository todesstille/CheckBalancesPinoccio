#![no_std]

pinocchio::nostd_panic_handler!();

use pinocchio::{
    account_info::AccountInfo,
    entrypoint,
    program_error::ProgramError,
    ProgramResult,
};

entrypoint!(process_instruction);

const TOKEN_ACC_AMOUNT_OFFSET: usize = 64;
const TOKEN_ACC_MIN_LEN_FOR_AMOUNT: usize = 72;

pub fn process_instruction(
    program_id: &pinocchio::pubkey::Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    match instruction_data.len() {
        0 => set_baseline(program_id, accounts),
        1 => check_profit(program_id, accounts),
        _ => Err(ProgramError::InvalidInstructionData),
    }
}

fn set_baseline(program_id: &pinocchio::pubkey::Pubkey, accounts: &[AccountInfo]) -> ProgramResult {
    if accounts.len() < 2 {
        return Err(ProgramError::NotEnoughAccountKeys);
    }
    let data_acc = &accounts[0];
    let token_acc = &accounts[1];

    if data_acc.owner() != program_id {
        return Err(ProgramError::IncorrectProgramId);
    }

    {
        let data = data_acc.try_borrow_data()?;
        if data.len() < 8 {
            return Err(ProgramError::InvalidAccountData);
        }
    }

    let amount = read_spl_token_amount(token_acc)?;

    {
        let mut data = data_acc.try_borrow_mut_data()?;
        data[0..8].copy_from_slice(&amount.to_le_bytes());
    }

    Ok(())
}

fn check_profit(program_id: &pinocchio::pubkey::Pubkey, accounts: &[AccountInfo]) -> ProgramResult {
    if accounts.len() < 2 {
        return Err(ProgramError::NotEnoughAccountKeys);
    }
    let data_acc = &accounts[0];
    let token_acc = &accounts[1];

    if data_acc.owner() != program_id {
        return Err(ProgramError::IncorrectProgramId);
    }

    let baseline = {
        let data = data_acc.try_borrow_data()?;
        if data.len() < 8 {
            return Err(ProgramError::InvalidAccountData);
        }
        let mut le = [0u8; 8];
        le.copy_from_slice(&data[0..8]);
        u64::from_le_bytes(le)
    };

    let current = read_spl_token_amount(token_acc)?;

    if current < baseline {
        return Err(ProgramError::Custom(1));
    }

    Ok(())
}

#[inline]
fn read_spl_token_amount(token_acc: &AccountInfo) -> Result<u64, ProgramError> {
    let data = token_acc.try_borrow_data()?;
    if data.len() < TOKEN_ACC_MIN_LEN_FOR_AMOUNT {
        return Err(ProgramError::InvalidAccountData);
    }
    let mut le = [0u8; 8];
    le.copy_from_slice(&data[TOKEN_ACC_AMOUNT_OFFSET..TOKEN_ACC_AMOUNT_OFFSET + 8]);
    Ok(u64::from_le_bytes(le))
}
