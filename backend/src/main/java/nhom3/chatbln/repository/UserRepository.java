
package nhom3.chatbln.repository;

import nhom3.chatbln.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Tìm tài khoản theo username
    Optional<User> findByUsername(String username);

    // Tìm tài khoản theo email (không phân biệt hoa thường)
    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findFirstByEmailIgnoreCaseOrderByIdAsc(String email);

    // Kiểm tra username đã tồn tại chưa
    boolean existsByUsername(String username);

    // Kiểm tra email đã tồn tại chưa
    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query("""
    SELECT u FROM User u
    WHERE u.id <> :currentUserId
    AND (
        LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
        OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
    )
    """)
    List<User> searchUsers(
            @Param("keyword") String keyword,
            @Param("currentUserId") Long currentUserId
    );
}
