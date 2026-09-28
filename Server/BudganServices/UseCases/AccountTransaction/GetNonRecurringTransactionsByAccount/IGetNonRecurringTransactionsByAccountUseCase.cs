using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace BudganServices.UseCases.AccountTransaction.GetNonRecurringTransactionsByAccount
{
    public interface IGetNonRecurringTransactionsByAccountUseCase : IBaseUseCaseWithResultValue<List<BOGetNonRecurringAccountTransaction>>
    {
        
    }
}
